-- ============================================================================
-- Link a booking back to the crew request it answers
-- ============================================================================
--
-- NOT YET APPLIED. Prerequisite for the matcher.
--
-- The doorbell shipped on 2026-07-31 with a hole its own header documented: a
-- booking had no way back to the crew_request it came from, so accepting one
-- could not resolve the sibling offers for that same request.
--
-- That is not a tidiness problem. booking_offers is a ranked ladder -- rank 1,
-- then a backup, then another -- and the sweeper advances down it when a window
-- expires. Without this link, a venue accepting at rank 1 leaves rank 2 sitting
-- at status 'offered', so the sweeper happily pings the backup for a crew that
-- is already booked. Two venues hold the same Friday night, both believe they
-- have it, and one of them finds out when nobody arrives.
--
-- The shape, for the record, because a stale comment says otherwise: a PENDING
-- BOOKING IS THE LIVE PING. booking_status.pending is documented in the enum as
-- "offer is live, venue has not responded (V7)", every doorbell function takes a
-- booking id, and /requests/:id is a booking.
--
-- 20260626120400_bookings.sql:108 still reads "the accepted offer materialises
-- the confirmed booking", which describes a design that was reconsidered before
-- the doorbell was built five weeks later. That file is left alone -- an applied
-- migration is a historical record, not a document to keep current -- and the
-- correction goes on the table itself below, where \d+ and any future reader
-- will find it.

alter table public.bookings
  add column crew_request_id uuid references public.crew_requests (id) on delete set null;

comment on column public.bookings.crew_request_id is
  'The crew request this booking answers. Nullable: a booking created by hand '
  'or by concierge onboarding has no request behind it. Set by the matcher.';

-- Partial: the sweeper and the accept path both look up live pings for one
-- request, and rows without a request are never part of that search.
create index bookings_crew_request_idx
  on public.bookings (crew_request_id)
  where crew_request_id is not null;

comment on table public.booking_offers is
  'Ranked ladder of candidate venues for one crew_request. The LIVE PING is a '
  'bookings row with status = pending, not a row here: booking_status.pending is '
  '"offer is live, venue has not responded", and every doorbell function takes a '
  'booking id. A row here records where that venue sits in the ladder and how it '
  'answered. Supersedes the comment in 20260626120400_bookings.sql, which '
  'predates the doorbell.';

-- ---- Resolve the ladder on accept -------------------------------------------
-- Same function, same signature, one new step on the accept path. The rest is
-- reproduced unchanged so this file is the whole truth about how a response is
-- handled, rather than a patch that has to be read alongside 20260731020000.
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

    -- This venue is out, but the crew still needs somewhere to go. Mark only
    -- THIS venue's offer declined and leave the rest of the ladder alone so the
    -- sweeper can move to the next rank.
    if v_booking.crew_request_id is not null then
      update public.booking_offers
         set status = 'declined', responded_at = now()
       where crew_request_id = v_booking.crew_request_id
         and venue_id = v_booking.venue_id
         and status = 'offered';
    end if;

    return query select 'declined'::text, null::text;
    return;
  end if;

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

  -- The crew is booked. Close the whole ladder in the same transaction as the
  -- accept, so there is no window in which the sweeper can see a live offer for
  -- a request that already has a confirmed booking.
  --
  -- 'skipped' rather than 'expired' or 'declined': those two describe something
  -- a venue did, or failed to do, and a backup that was never pinged did
  -- neither. A venue's decline rate should not be polluted by requests that
  -- were answered before they ever reached it.
  if v_booking.crew_request_id is not null then
    -- Casts are not decoration: a bare CASE yields text, and assigning text to an
    -- offer_status column raises 42804 at runtime, inside the accept path, after
    -- the booking has already been confirmed.
    update public.booking_offers
       set status = case when venue_id = v_booking.venue_id
                         then 'accepted'::public.offer_status
                         else 'skipped'::public.offer_status
                    end,
           responded_at = now()
     where crew_request_id = v_booking.crew_request_id
       and status = 'offered';

    -- Any OTHER live ping for this request is now stale. In the normal ladder
    -- only one is live at a time, but a retry or a hand-created booking can
    -- produce two, and a crew must never end up with two confirmed venues.
    update public.bookings
       set status = 'expired', responded_at = now()
     where crew_request_id = v_booking.crew_request_id
       and id <> p_booking_id
       and status = 'pending';
  end if;

  return query select 'accepted'::text, v_ref;
end;
$$;

revoke execute on function public.respond_to_booking(uuid, text, text) from public;
grant execute on function public.respond_to_booking(uuid, text, text) to anon, authenticated;
