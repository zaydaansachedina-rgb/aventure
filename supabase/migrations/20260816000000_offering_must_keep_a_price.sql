-- ============================================================================
-- An offering cannot become free, and a rung cannot come back from the dead
-- ============================================================================
--
-- 20260814000000_create_offering_rpc.sql already wrote down the failure this
-- migration finishes closing. Its header says it plainly: an offering with no
-- price items totals zero, "and the matcher will happily offer it to a crew as
-- a free booking."
--
-- That migration closed the CREATE path. An offering is now born with a price,
-- in one transaction, and cannot be half-made.
--
-- It did not close the EDIT path. offering_price_items_owner
-- (20260805000000_pricing_components.sql:172) is `for all` with no column list
-- and no last-row guard, so a venue that deactivates its final price line lands
-- in exactly the state the RPC exists to prevent. apps/venue's removePriceItem
-- does this with one PostgREST call, and compute_offering_total then sums the
-- items it finds, which is none, and returns zero.
--
-- Zero is not merely wrong, it is the best possible rank. match_crew_request
-- orders by total_cents ascending, so an unpriced offering does not just slip
-- through, it outranks every honestly priced venue in the region and wins rank 1
-- on every request it is eligible for. The bookings it takes carry
-- amount_cents = 0 and payout_amount_cents = 0.
--
-- Two guards, because they fail differently:
--
--   The trigger stops the state being reachable at all, on any write path.
--   The matcher filter stops a zero total being bookable even if one exists.
--
-- The second is not redundant. The trigger deliberately permits an INACTIVE
-- offering to be stripped of prices (see below), so "deactivate, unprice,
-- reactivate" is a legal sequence that lands on a zero-priced active offering.
-- The matcher filter is what makes that sequence harmless.

-- ---- 1. An active offering keeps at least one active price -------------------
-- AFTER STATEMENT with transition tables, not BEFORE ROW, and the reason is the
-- whole design.
--
-- The obvious version is a row-level trigger that counts the other active lines
-- and refuses when the count reaches zero. It does not work. Postgres does not
-- show a statement its own in-progress row changes, so
--
--     update offering_price_items set is_active = false where offering_id = $1
--
-- passes on every row: each one looks around, sees every sibling still active,
-- and allows itself through. One PostgREST call empties the offering with the
-- guard fully installed. The check has to run once, after the statement, against
-- the state the statement actually produced.
--
-- Checking the union of old and new offering_ids also covers a row whose
-- offering_id is UPDATED, which moves a price line to another offering and can
-- strip the one it left. A row-level guard keyed on NEW never looks at the
-- offering that just lost its last price.
--
-- No INSERT trigger: adding a row cannot reduce a count.
create or replace function public.offering_keeps_a_price()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids      uuid[];
  v_offering uuid;
begin
  -- Branching on TG_OP rather than reading one name in both cases, because a
  -- DELETE has no NEW table to read and plpgsql only prepares the statement in
  -- the branch it actually runs.
  if tg_op = 'UPDATE' then
    select array_agg(distinct s.id) into v_ids
      from (select offering_id as id from touched_new
            union
            select offering_id from touched_old) s;
  else
    select array_agg(distinct offering_id) into v_ids from touched_old;
  end if;

  foreach v_offering in array coalesce(v_ids, '{}'::uuid[])
  loop
    -- One test covers two cases. A cascade from `delete from offerings` arrives
    -- with the parent already gone: that is the whole offering being removed,
    -- not a venue unpricing a live one. And an offering that is merely INACTIVE
    -- cannot be matched at all (match_crew_request joins `on o.is_active`), so
    -- tidying its prices is not a booking hazard. Guarding it would be a rule
    -- the owner could not satisfy without deleting rows they may want to keep.
    if not exists (
      select 1 from public.offerings o where o.id = v_offering and o.is_active
    ) then
      continue;
    end if;

    if not exists (
      select 1 from public.offering_price_items i
       where i.offering_id = v_offering and i.is_active
    ) then
      raise exception
        'an active offering must keep at least one active price, and this write would leave none'
        using errcode = '23514',
              hint = 'Add the replacement price first, or deactivate the offering itself.';
    end if;
  end loop;

  return null;
end;
$$;

comment on function public.offering_keeps_a_price is
  'Refuses any statement that leaves an ACTIVE offering with no active price '
  'item. compute_offering_total sums nothing and returns zero, and the matcher '
  'ranks cheapest-first, so that state would win every match at no charge.';

drop trigger if exists trg_offering_keeps_a_price on public.offering_price_items;
drop trigger if exists trg_offering_keeps_a_price_upd on public.offering_price_items;
drop trigger if exists trg_offering_keeps_a_price_del on public.offering_price_items;

-- Separate triggers per verb because a transition-table trigger may name only
-- the tables its event actually produces. Both funnel into one function, which
-- reads the union under a single name.
create trigger trg_offering_keeps_a_price_upd
  after update on public.offering_price_items
  referencing old table as touched_old new table as touched_new
  for each statement execute function public.offering_keeps_a_price();

create trigger trg_offering_keeps_a_price_del
  after delete on public.offering_price_items
  referencing old table as touched_old
  for each statement execute function public.offering_keeps_a_price();

-- ---- 2. The matcher will not offer something for nothing ---------------------
-- Identical to 20260811000000_matcher_hardening.sql except for the
-- `where total_cents > 0` on `best`. Restated in full because the function is
-- replaced wholesale; a diff against that file is the honest way to read this.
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
      -- The backstop. The trigger above makes an unpriced ACTIVE offering
      -- unreachable, but "deactivate, unprice, reactivate" is still a legal
      -- sequence, and a total of zero must never be the cheapest rung rather
      -- than no rung at all. Filtered here rather than in `candidate` so the
      -- already-computed column is reused instead of calling
      -- compute_offering_total a second time per row.
     where total_cents > 0
     order by venue_id, total_cents asc, offering_id
  ),
  ranked as (
    select venue_id, offering_id,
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

-- ---- 3. rollback_ping only revives the rung it actually pinged ----------------
-- The reset had no status filter, so it wrote 'offered' over whatever the rung
-- held. Today that is always already 'offered' (ping_next_venue never marks the
-- rung it pings), which makes the write a no-op and the bug invisible. It stops
-- being invisible the moment anything else moves that row: an accepted or
-- declined rung would be resurrected and re-pinged by a later tick.
--
-- Narrowing to 'offered' means the statement can only ever confirm the state it
-- expected, and a surprise is left alone instead of overwritten.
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
    return false;
  end if;

  delete from public.bookings where id = p_booking_id;

  update public.booking_offers
     set status = 'offered'::public.offer_status, responded_at = null
   where crew_request_id = v_booking.crew_request_id
     and venue_id = v_booking.venue_id
     and status = 'offered';

  return true;
end;
$$;

revoke execute on function public.rollback_ping(uuid) from public, anon, authenticated;
grant execute on function public.rollback_ping(uuid) to service_role;
