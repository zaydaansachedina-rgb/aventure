-- ============================================================================
-- Aventure venue app — the tokenized doorbell
--
-- The booking-request screen (V7, /requests/:id) opens from an SMS link. It has
-- to be answerable with NO session, and that is a product requirement rather
-- than a convenience:
--
--   * The response window is short. compute_response_window
--     (20260626120600_response_windows.sql) gives 60 minutes at >= 3h lead,
--     30 minutes under 3h, and a 10-minute floor. A password prompt, a
--     forgotten password, and a laptop-vs-phone session mismatch all fit
--     inside that.
--   * The SMS goes to venues.doorbell_phone, which is a front-desk phone. RLS
--     is single-owner (owner_user_id = auth.uid()) and multi-staff logins are
--     Phase 3, so the only account that could answer is the owner's.
--   * Every timeout routes the crew to a backup venue (booking_offers). The
--     founding venue silently loses the booking and Aventure concludes venues
--     are unreliable, when the cause was a login wall.
--
-- So the link carries its own credential. Security rests on the token being
-- unguessable (24 random bytes, 192 bits) rather than on a session.
--
-- The token is stored HASHED, never in plaintext. It is a bearer credential
-- that grants read plus accept/decline on one booking, so a database leak must
-- not hand over a working set of doorbell links. The plaintext is returned
-- exactly once, to the service-role caller that creates the booking and builds
-- the SMS.
--
-- SCHEMA GAP FOUND HERE, deliberately not papered over: bookings has crew_id
-- but no crew_request_id, while booking_offers is keyed on crew_request_id.
-- There is therefore no join from an accepted booking back to the offer
-- fan-out it came from, so this migration cannot resolve the losing sibling
-- offers on accept. Adding bookings.crew_request_id is the fix, but it belongs
-- with the matcher that writes both tables (nothing writes either today), not
-- smuggled in here. Logged rather than guessed at.
-- ============================================================================

alter table public.bookings
  add column if not exists doorbell_token_hash text unique;

comment on column public.bookings.doorbell_token_hash is
  'sha256 of the doorbell link token, hex. Never store the plaintext: the token '
  'is a bearer credential for read + accept/decline on this booking. Minted by '
  'mint_doorbell_token(), which returns the plaintext once.';

-- Not granted to authenticated or anon in any column grant, so the hash is not
-- readable through PostgREST by either role. 20260731000000_venue_write_hardening
-- already replaced the blanket SELECT with an explicit column list that this
-- column is absent from.

-- ---- Minting -----------------------------------------------------------------
-- Service role only: the caller is the matching engine, at the moment it
-- creates the booking and needs a link for the SMS.
create or replace function public.mint_doorbell_token(p_booking_id uuid)
returns text
language plpgsql
security definer
-- pgcrypto lands in public on a fresh database (20260626115900_helpers.sql
-- creates it unqualified) but in `extensions` on Supabase. Naming both keeps
-- gen_random_bytes/digest resolvable either way.
set search_path = public, extensions
as $$
declare
  v_token text;
begin
  -- 24 bytes = 192 bits. URL-safe by construction (hex).
  v_token := encode(gen_random_bytes(24), 'hex');

  update public.bookings
     set doorbell_token_hash = encode(digest(v_token, 'sha256'), 'hex')
   where id = p_booking_id;

  if not found then
    raise exception 'booking not found: %', p_booking_id using errcode = 'P0002';
  end if;

  return v_token;
end;
$$;

revoke execute on function public.mint_doorbell_token(uuid) from public, anon, authenticated;

-- ---- Reading the request ------------------------------------------------------
-- Returns exactly the fields the BookingRequest view model renders
-- (apps/venue/src/data/repo.ts). Deliberately omits crew_id,
-- crew_leader_user_id, payment_intent_id and commission_cents: a bearer token
-- on a front-desk phone should not widen what the venue can see beyond what its
-- own authenticated session can.
create or replace function public.get_booking_by_token(
  p_booking_id uuid,
  p_token      text
)
returns table (
  id                   uuid,
  offering_name        text,
  starts_at            timestamptz,
  ends_at              timestamptz,
  party_size           integer,
  crew_leader_name     text,
  amount_cents         integer,
  payout_amount_cents  integer,
  request_expires_at   timestamptz,
  status               public.booking_status,
  venue_name           text,
  venue_timezone       text,
  notes                jsonb
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select b.id,
         o.name,
         b.starts_at,
         b.ends_at,
         b.party_size,
         b.crew_leader_name,
         b.amount_cents,
         b.payout_amount_cents,
         b.request_expires_at,
         b.status,
         v.name,
         v.timezone,
         coalesce(
           (select jsonb_agg(jsonb_build_object('type', n.type, 'body', n.body)
                             order by n.created_at)
              from public.booking_notes n
             where n.booking_id = b.id),
           '[]'::jsonb
         )
    from public.bookings b
    join public.offerings o on o.id = b.offering_id
    join public.venues    v on v.id = b.venue_id
   where b.id = p_booking_id
     and b.doorbell_token_hash is not null
     and b.doorbell_token_hash = encode(digest(p_token, 'sha256'), 'hex');
$$;

-- ---- Responding ---------------------------------------------------------------
-- Every check that decides whether a response is valid runs HERE, in Postgres,
-- not in the browser. The screen's countdown is computed from the client clock;
-- a client 15 minutes slow would otherwise leave Accept enabled past the
-- deadline, the UPDATE would succeed (bookings_update carries no expiry
-- predicate), and the sweeper may already have expired the row and routed the
-- crew to a backup: two venues confirmed for one crew.
--
-- Returns an outcome instead of raising for the expected cases. A venue tapping
-- a link that already expired, or that a colleague already answered, is a
-- normal event on a shared phone, not an exception.
create or replace function public.respond_to_booking(
  p_booking_id uuid,
  p_token      text,
  p_action     text
)
returns table (outcome text, confirmation_reference text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_booking  public.bookings%rowtype;
  v_ref      text;
  v_attempts int := 0;
begin
  if p_action not in ('accept', 'decline') then
    raise exception 'unknown action: %', p_action using errcode = '22023';
  end if;

  select * into v_booking
    from public.bookings b
   where b.id = p_booking_id
     and b.doorbell_token_hash is not null
     and b.doorbell_token_hash = encode(digest(p_token, 'sha256'), 'hex')
   for update;

  if not found then
    return query select 'not_found'::text, null::text;
    return;
  end if;

  if v_booking.status <> 'pending' then
    -- Already answered, by this venue on another device or by the sweeper.
    -- Hand back the reference so an accepted booking still shows its code.
    return query select 'already_answered'::text, v_booking.confirmation_reference;
    return;
  end if;

  if v_booking.request_expires_at is not null and v_booking.request_expires_at <= now() then
    return query select 'expired'::text, null::text;
    return;
  end if;

  if p_action = 'decline' then
    update public.bookings
       set status = 'declined', responded_at = now()
     where id = p_booking_id;
    return query select 'declined'::text, null::text;
    return;
  end if;

  -- Accept. confirmation_reference is UNIQUE, so mint with retry rather than
  -- letting a collision surface as a raw 23505 at the worst possible moment.
  -- 6 chars from a 32-char alphabet is ~1.07e9 values, three orders of
  -- magnitude more headroom than the 4-char client-side version this replaces.
  loop
    v_attempts := v_attempts + 1;
    v_ref := 'AVN-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 6));
    begin
      update public.bookings
         set status = 'confirmed',
             responded_at = now(),
             confirmation_reference = v_ref
       where id = p_booking_id;
      exit;
    exception when unique_violation then
      if v_attempts >= 5 then
        raise;
      end if;
    end;
  end loop;

  return query select 'accepted'::text, v_ref;
end;
$$;

-- anon MUST hold execute on both: the doorbell is opened from an SMS on a
-- device with no session, which is the entire point of the token. authenticated
-- gets it too so an owner who happens to be signed in on the same browser is
-- not treated differently.
revoke execute on function public.get_booking_by_token(uuid, text) from public;
revoke execute on function public.respond_to_booking(uuid, text, text) from public;
grant execute on function public.get_booking_by_token(uuid, text) to anon, authenticated;
grant execute on function public.respond_to_booking(uuid, text, text) to anon, authenticated;

comment on function public.respond_to_booking is
  'Accept or decline a booking from the SMS doorbell link. Validates token, '
  'pending status, and the expiry window server-side. Returns accepted / '
  'declined / already_answered / expired / not_found rather than raising: on a '
  'shared front-desk phone those are normal outcomes, not errors.';
