-- ============================================================================
-- The matcher, hardened against concurrency, double-booking and time passing
-- ============================================================================
--
-- 20260808000000 worked on the happy path and had no defence against two things
-- happening at once, a delivery failing, or a request outliving its usefulness.
-- Every fix below is a real failure a venue or a crew would have experienced.

-- ---- Two small predicates, so the matcher and the ping agree ------------------
-- Both checks have to run TWICE: once when the ladder is built, and again at the
-- moment of the ping. Fan-out can happen days before rank 3 is reached, and a
-- venue that was free on Tuesday can be booked solid by Thursday. Sharing one
-- definition is the only way the two callers cannot drift.

create or replace function public.venue_slot_is_free(
  p_venue_id  uuid,
  p_starts_at timestamptz,
  p_ends_at   timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
      from public.bookings b
     where b.venue_id = p_venue_id
       and b.status in ('pending', 'confirmed', 'arrived', 'completed')
       -- '[)' so a session ending at 20:00 does not collide with one starting
       -- at 20:00. Back to back is legal; overlapping is not.
       --
       -- ends_at is nullable, and a null must not read as a zero-length booking
       -- that collides with nothing. Two hours is longer than every offering
       -- this product has (escape rooms, axe lanes, climbing sessions), so it
       -- errs toward refusing a booking rather than double-selling a room.
       and tstzrange(b.starts_at,
                     coalesce(b.ends_at, b.starts_at + interval '2 hours'), '[)')
        && tstzrange(p_starts_at, p_ends_at, '[)')
  );
$$;

comment on function public.venue_slot_is_free is
  'False when the venue already has a live booking overlapping the slot. Nothing '
  'else enforced this: booking_within_availability only checks opening hours, so '
  'a venue with a confirmed 7pm Friday was still a candidate for another one.';

create or replace function public.venue_has_day_capacity(
  p_venue_id  uuid,
  p_starts_at timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when v.max_groups_per_day is null then true
    else (
      select count(*)
        from public.bookings b
       where b.venue_id = v.id
         and b.status in ('pending', 'confirmed', 'arrived', 'completed')
         -- Venue-local date, not UTC. A 9pm Toronto booking belongs to that
         -- venue's Friday, not to Saturday because UTC rolled over.
         and (b.starts_at at time zone v.timezone)::date
           = (p_starts_at at time zone v.timezone)::date
    ) < v.max_groups_per_day
  end
    from public.venues v
   where v.id = p_venue_id;
$$;

comment on function public.venue_has_day_capacity is
  'Honours venues.max_groups_per_day, which onboarding has collected since '
  '20260731010000 and nothing has ever enforced.';

revoke execute on function public.venue_slot_is_free(uuid, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.venue_has_day_capacity(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.venue_slot_is_free(uuid, timestamptz, timestamptz) to service_role;
grant execute on function public.venue_has_day_capacity(uuid, timestamptz) to service_role;

-- ---- Undo a ping whose email never left --------------------------------------
-- The dispatcher creates the booking, then sends. When the send fails the
-- booking still exists, holds the rung until it expires, and the ladder walks
-- past a venue that was never contacted. A Resend outage did not delay bookings,
-- it silently consumed every venue on every ladder.
create or replace function public.rollback_ping(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or v_booking.status <> 'pending' then
    -- Answered between the failed send and this call. Someone got the link
    -- anyway (forwarded, retried); leave their answer alone.
    return false;
  end if;

  delete from public.bookings where id = p_booking_id;

  -- Back to 'offered', not 'skipped'. The venue was never asked, so it keeps
  -- its place in the ladder and is retried on the next tick.
  update public.booking_offers
     set status = 'offered'::public.offer_status, responded_at = null
   where crew_request_id = v_booking.crew_request_id
     and venue_id = v_booking.venue_id;

  return true;
end;
$$;

revoke execute on function public.rollback_ping(uuid) from public, anon, authenticated;
grant execute on function public.rollback_ping(uuid) to service_role;

-- ---- Fan-out, now refusing venues that cannot actually take the booking ------
create or replace function public.match_crew_request(p_crew_request_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req    public.crew_requests%rowtype;
  v_count  integer := 0;
begin
  select * into v_req from public.crew_requests where id = p_crew_request_id;
  if not found then
    raise exception 'no such crew request: %', p_crew_request_id using errcode = '22023';
  end if;

  with candidate as (
    select v.id  as venue_id,
           o.id  as offering_id,
           (public.compute_offering_total(o.id, v_req.party_size)).total_cents as total_cents
      from public.venues v
      join public.offerings o on o.venue_id = v.id and o.is_active
     where v.accepting_bookings
       and v.onboarding_completed_at is not null
       and o.capacity >= v_req.party_size
       and public.booking_within_availability(
             v.id,
             v_req.starts_at,
             v_req.starts_at + make_interval(mins => o.duration_minutes))
       and exists (
         select 1 from public.availability_hours ah where ah.venue_id = v.id
       )
       and public.venue_slot_is_free(
             v.id,
             v_req.starts_at,
             v_req.starts_at + make_interval(mins => o.duration_minutes))
       and public.venue_has_day_capacity(v.id, v_req.starts_at)
       and not exists (
         select 1 from public.booking_offers bo
          where bo.crew_request_id = p_crew_request_id
            and bo.venue_id = v.id
       )
  ),
  best as (
    select distinct on (venue_id) venue_id, offering_id, total_cents
      from candidate
     order by venue_id, total_cents asc, offering_id
  ),
  ranked as (
    select venue_id, offering_id,
           -- Rank continues past any rungs already on this ladder, so a re-match
           -- that finds a newly eligible venue appends rather than colliding
           -- with an existing rank.
           row_number() over (order by total_cents asc, venue_id)
             + coalesce((select max(rank) from public.booking_offers
                          where crew_request_id = p_crew_request_id), 0) as rank
      from best
  )
  insert into public.booking_offers
    (crew_request_id, venue_id, offering_id, quest_starts_at, rank)
  select p_crew_request_id, venue_id, offering_id, v_req.starts_at, rank
    from ranked;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.match_crew_request(uuid) from public, anon, authenticated;
grant execute on function public.match_crew_request(uuid) to service_role;

-- ---- The ping, serialised and re-checked -------------------------------------
create or replace function public.ping_next_venue(p_crew_request_id uuid)
returns table (
  booking_id   uuid,
  token        text,
  venue_id     uuid,
  venue_name   text,
  recipient    text,
  party_size   integer,
  starts_at    timestamptz,
  expires_at   timestamptz,
  amount_cents integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req      public.crew_requests%rowtype;
  v_offer    public.booking_offers%rowtype;
  v_offering public.offerings%rowtype;
  v_leader   text;
  v_total    integer;
  v_booking  uuid;
  v_token    text;
  v_ends_at  timestamptz;
begin
  -- FOR UPDATE is the whole fix for the worst bug in the original.
  --
  -- net.http_post is asynchronous, so pg_cron does not wait for a run to finish
  -- before starting the next. A dispatcher working through 50 requests with a
  -- network call each comfortably exceeds the minute between ticks, and two runs
  -- overlap. Without this lock both read "no live ping" before either commits,
  -- and both insert one. `for update skip locked` on the offer did not help: the
  -- second call simply skipped to rank 2 and pinged that venue as well.
  --
  -- Two venues holding the same Friday night, both believing they have it. The
  -- exact thing the ladder exists to prevent.
  select * into v_req
    from public.crew_requests
   where id = p_crew_request_id
   for update;
  if not found then
    return;
  end if;

  if exists (
    select 1 from public.bookings
     where crew_request_id = p_crew_request_id
       and status in ('pending', 'confirmed', 'arrived', 'completed')
  ) then
    return;
  end if;

  -- The slot and capacity checks run AGAIN here, not just at fan-out. A ladder
  -- built on Tuesday can reach rank 3 on Thursday, by which point that venue may
  -- have taken a booking through some other path.
  select bo.* into v_offer
    from public.booking_offers bo
    join public.offerings o on o.id = bo.offering_id
   where bo.crew_request_id = p_crew_request_id
     and bo.status = 'offered'
     and (bo.notify_after is null or bo.notify_after <= now())
     and public.venue_slot_is_free(
           bo.venue_id, v_req.starts_at,
           v_req.starts_at + make_interval(mins => o.duration_minutes))
     and public.venue_has_day_capacity(bo.venue_id, v_req.starts_at)
   order by bo.rank
   limit 1
   for update of bo skip locked;

  if not found then
    -- Nothing left to try. Mark it so the dispatcher stops reconsidering this
    -- request every minute forever, and so a human can see it failed to match
    -- rather than assuming it is still working.
    if not exists (
      select 1 from public.booking_offers
       where crew_request_id = p_crew_request_id and status = 'offered'
    ) then
      update public.crew_requests set status = 'unmatched'
       where id = p_crew_request_id and status = 'matching';
    end if;
    return;
  end if;

  select * into v_offering from public.offerings where id = v_offer.offering_id;
  v_ends_at := v_req.starts_at + make_interval(mins => v_offering.duration_minutes);

  select coalesce(nullif(trim(p.first_name || ' ' || coalesce(p.last_initial, '')), ''), 'A crew')
    into v_leader
    from public.crews c
    left join public.profiles p on p.id = c.leader_user_id
   where c.id = v_req.crew_id;

  select (public.compute_offering_total(v_offer.offering_id, v_req.party_size)).total_cents
    into v_total;

  insert into public.bookings (
    crew_request_id, venue_id, offering_id, crew_id, crew_leader_name,
    starts_at, ends_at, party_size, amount_cents, payout_amount_cents
  ) values (
    p_crew_request_id, v_offer.venue_id, v_offer.offering_id, v_req.crew_id,
    coalesce(v_leader, 'A crew'),
    v_req.starts_at, v_ends_at, v_req.party_size,
    coalesce(v_total, 0), coalesce(v_total, 0)
  )
  returning id into v_booking;

  v_token := public.mint_doorbell_token(v_booking);

  return query
    select v_booking, v_token, v_offer.venue_id, v.name,
           public.doorbell_recipient(v_offer.venue_id),
           v_req.party_size, v_req.starts_at, b.request_expires_at,
           coalesce(v_total, 0)
      from public.venues v
      join public.bookings b on b.id = v_booking
     where v.id = v_offer.venue_id;
end;
$$;

revoke execute on function public.ping_next_venue(uuid) from public, anon, authenticated;
grant execute on function public.ping_next_venue(uuid) to service_role;

-- ---- Responding: tell an expired window apart from an answered one -----------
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

  -- Expiry is checked BEFORE the answered check, and covers the swept row too.
  --
  -- The old order reported 'already_answered' for a window that had simply run
  -- out, so a venue tapping Accept one second late was told a colleague had
  -- answered. Those are different facts: one means "you were beaten to it", the
  -- other means "you were too slow", and only the second is worth changing how
  -- you work.
  if v_booking.status = 'expired'
     or (v_booking.status = 'pending'
         and v_booking.request_expires_at is not null
         and v_booking.request_expires_at <= now()) then
    return query select 'expired'::text, null::text;
    return;
  end if;

  if v_booking.status <> 'pending' then
    return query select 'already_answered'::text, v_booking.confirmation_reference;
    return;
  end if;

  if p_action = 'decline' then
    update public.bookings
       set status = 'declined', responded_at = now()
     where id = p_booking_id;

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

  if v_booking.crew_request_id is not null then
    update public.booking_offers
       set status = case when venue_id = v_booking.venue_id
                         then 'accepted'::public.offer_status
                         else 'skipped'::public.offer_status
                    end,
           responded_at = now()
     where crew_request_id = v_booking.crew_request_id
       and status = 'offered';

    update public.bookings
       set status = 'expired', responded_at = now()
     where crew_request_id = v_booking.crew_request_id
       and id <> p_booking_id
       and status = 'pending';

    -- The request is answered. Without this it stays 'matching' forever, and the
    -- dispatcher's oldest-50 batch fills with satisfied requests until genuinely
    -- new ones are never reached.
    update public.crew_requests
       set status = 'matched'
     where id = v_booking.crew_request_id;
  end if;

  return query select 'accepted'::text, v_ref;
end;
$$;

revoke execute on function public.respond_to_booking(uuid, text, text) from public;
grant execute on function public.respond_to_booking(uuid, text, text) to anon, authenticated, service_role;
