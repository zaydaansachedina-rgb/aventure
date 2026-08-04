-- ============================================================================
-- The matcher: turn a crew request into a ranked ladder, and ping the top rung
-- ============================================================================
--
-- NOT YET APPLIED.
--
-- Everything for the doorbell existed except the thing that rings it. The
-- response-window maths, the closed-hours guard, the tokenised answer screen and
-- the ladder-resolution on accept were all built and tested against a booking
-- that nothing ever created.
--
-- Three functions, service-role only, because every one of them writes rows on
-- behalf of a crew the caller is not:
--
--   match_crew_request   fan a request out to ranked candidate venues
--   ping_next_venue      turn the top live rung into a pending booking + token
--   expire_due_pings     let a stale ping die and free the ladder to advance
--
-- Delivery is deliberately absent. These return what to send and to whom; an
-- Edge Function does the sending. SMS needs a registered business and a
-- government ID to buy a number, which this project does not have yet, so the
-- first channel is email over Resend. When that changes, the change is in the
-- Edge Function, not here.

-- ---- Where a booking ping is delivered --------------------------------------
-- A separate address from the owner's login, for the same reason the doorbell
-- SMS goes to a front-desk phone rather than the owner's mobile: the person who
-- answers a 30-minute booking window is whoever is working, not whoever signed
-- the contract. Falls back to the owner's account email so a venue that never
-- sets one is still reachable.
alter table public.venues
  add column doorbell_email text;

alter table public.venues
  add constraint venues_doorbell_email_shape
  check (doorbell_email is null or doorbell_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');

comment on column public.venues.doorbell_email is
  'Where booking requests are emailed. Null means fall back to the owner auth '
  'email; see doorbell_recipient().';

-- SECURITY DEFINER because it reads auth.users, which no client role may touch.
-- Returns only an address, and only for a venue that already exists.
create or replace function public.doorbell_recipient(p_venue_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(v.doorbell_email, u.email)
    from public.venues v
    join auth.users u on u.id = v.owner_user_id
   where v.id = p_venue_id;
$$;

revoke execute on function public.doorbell_recipient(uuid) from public, anon, authenticated;
grant execute on function public.doorbell_recipient(uuid) to service_role;

-- ---- 1. Fan out --------------------------------------------------------------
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

  -- Rank by what the crew actually pays, cheapest first.
  --
  -- Not a placeholder for a smarter model so much as an honest floor: it is
  -- explainable to a venue that asks why it was not pinged, deterministic enough
  -- to test, and it uses the real total rather than a headline price, so a venue
  -- whose cheap admission hides a mandatory rental does not outrank one that
  -- quotes the whole thing. Personality fit and distance belong here later; both
  -- need data the schema does not carry yet.
  --
  -- The tie-break on venue id is load-bearing for tests, not cosmetics: without
  -- it two equally priced venues swap ranks between runs.
  with candidate as (
    select v.id  as venue_id,
           o.id  as offering_id,
           (public.compute_offering_total(o.id, v_req.party_size)).total_cents as total_cents
      from public.venues v
      join public.offerings o on o.venue_id = v.id and o.is_active
     where v.accepting_bookings
       and v.onboarding_completed_at is not null
       and o.capacity >= v_req.party_size
       -- Same predicate the insert trigger enforces. Filtering here rather than
       -- letting the guard raise means a closed venue is quietly not a
       -- candidate, instead of aborting the whole fan-out.
       and public.booking_within_availability(
             v.id,
             v_req.starts_at,
             v_req.starts_at + make_interval(mins => o.duration_minutes))
       -- AND it must have said when it is open at all.
       --
       -- booking_within_availability returns TRUE for a venue with no hours on
       -- record, which is right for the insert guard: it stops a half-configured
       -- venue being unable to accept anything. It is wrong here. The guard
       -- answers "is this slot forbidden", and silence is not a prohibition; the
       -- matcher asks "should we wake this venue up on a Tuesday night", and
       -- silence is not an invitation. Without this a venue that never finished
       -- setting hours outranks every venue that did.
       and exists (
         select 1 from public.availability_hours ah where ah.venue_id = v.id
       )
       and not exists (
         select 1 from public.booking_offers bo
          where bo.crew_request_id = p_crew_request_id
            and bo.venue_id = v.id
       )
  ),
  -- One offering per venue: the cheapest that fits. A venue with three rooms
  -- should occupy one rung of the ladder, not three.
  best as (
    select distinct on (venue_id) venue_id, offering_id, total_cents
      from candidate
     order by venue_id, total_cents asc, offering_id
  ),
  ranked as (
    select venue_id, offering_id,
           row_number() over (order by total_cents asc, venue_id) as rank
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

-- The grant is not optional. `revoke ... from public` strips the implicit grant
-- every role holds, service_role included, so without this the Edge Function
-- that drives all of it fails on its first call with 42501. Being SECURITY
-- DEFINER does not help: that governs whose privileges apply INSIDE the body,
-- not who is allowed to call it.
revoke execute on function public.match_crew_request(uuid) from public, anon, authenticated;
grant execute on function public.match_crew_request(uuid) to service_role;

-- ---- 2. Ping the top live rung ------------------------------------------------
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
begin
  select * into v_req from public.crew_requests where id = p_crew_request_id;
  if not found then
    return;
  end if;

  -- Never two live pings for one request. The ladder is strictly sequential:
  -- ping, wait out the window, expire, then advance. Pinging rank 2 while rank 1
  -- is still holding is how a crew ends up with two venues expecting them.
  if exists (
    select 1 from public.bookings
     where crew_request_id = p_crew_request_id
       and status in ('pending', 'confirmed', 'arrived', 'completed')
  ) then
    return;
  end if;

  select * into v_offer
    from public.booking_offers
   where crew_request_id = p_crew_request_id
     and status = 'offered'
     -- notify_after holds a far-out request out of a venue's quiet hours. A
     -- rung whose time has not come is not skipped, it is simply not yet due.
     and (notify_after is null or notify_after <= now())
   order by rank
   limit 1
   for update skip locked;

  if not found then
    return;
  end if;

  select * into v_offering from public.offerings where id = v_offer.offering_id;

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
    v_req.starts_at,
    v_req.starts_at + make_interval(mins => v_offering.duration_minutes),
    v_req.party_size,
    coalesce(v_total, 0),
    -- Founding venues keep everything; commission_cents defaults to 0 and the
    -- payout equals the total. When commission starts, this is the line that
    -- changes, and bookings freezes it per booking on purpose.
    coalesce(v_total, 0)
  )
  returning id into v_booking;

  v_token := public.mint_doorbell_token(v_booking);

  return query
    select v_booking,
           v_token,
           v_offer.venue_id,
           v.name,
           public.doorbell_recipient(v_offer.venue_id),
           v_req.party_size,
           v_req.starts_at,
           b.request_expires_at,
           coalesce(v_total, 0)
      from public.venues v
      join public.bookings b on b.id = v_booking
     where v.id = v_offer.venue_id;
end;
$$;

revoke execute on function public.ping_next_venue(uuid) from public, anon, authenticated;
grant execute on function public.ping_next_venue(uuid) to service_role;

-- ---- 3. Let a stale ping die --------------------------------------------------
-- Without this the ladder stops at the first venue that simply does not answer,
-- which is the common case, not the rare one. A venue that is mid-shift and does
-- not check email for an hour must cost the crew that venue, not the whole
-- request.
create or replace function public.expire_due_pings()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  with expired as (
    update public.bookings
       set status = 'expired', responded_at = now()
     where status = 'pending'
       and request_expires_at is not null
       and request_expires_at <= now()
    returning crew_request_id, venue_id
  )
  update public.booking_offers bo
     set status = 'expired'::public.offer_status, responded_at = now()
    from expired e
   where bo.crew_request_id is not distinct from e.crew_request_id
     and bo.venue_id = e.venue_id
     and bo.status = 'offered';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.expire_due_pings() from public, anon, authenticated;
grant execute on function public.expire_due_pings() to service_role;
