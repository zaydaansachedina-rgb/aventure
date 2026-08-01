-- ============================================================================
-- Aventure venue app — dashboard KPIs
--
-- Two reasons this is a function rather than a client-side query:
--
-- 1. PostgREST aggregate endpoints are gated behind db-aggregates-enabled and
--    vary by version. The KPI strip is the first thing a venue owner sees; it
--    should not depend on a setting that can be off.
-- 2. Three of these numbers need a venue-LOCAL day boundary, and the client
--    does not reliably know the venue's timezone at the moment it renders.
--    Doing the date arithmetic here, against venues.timezone, is the only
--    version that is correct for a venue whose day rolls over at a different
--    hour than the browser's.
--
-- Deliberately absent: an occupancy percentage. The mock computed one by
-- dividing seats booked by a hardcoded 60 (apps/venue/src/data/repo.ts). There
-- is no seat-capacity column, and an escape-room owner who knows their own
-- capacity would spot a fabricated percentage immediately, taking the
-- credibility of every other number on the screen with it.
--
-- What is returned instead is groups against venues.max_groups_per_day, the
-- number the owner actually entered at onboarding
-- (20260731010000_venue_onboarding_rpc.sql), and NULL when they never entered
-- one. NULL means "we do not know", and the UI must render it as unavailable
-- rather than substituting a guess.
-- ============================================================================

create or replace function public.venue_dashboard_kpis()
returns table (
  bookings_today          integer,
  groups_capacity         integer,   -- null when never captured
  seats_booked_today      integer,
  revenue_pending_cents   bigint,
  no_shows_this_week      integer,
  pending_requests        integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_venue public.venues%rowtype;
begin
  select * into v_venue
    from public.venues
   where owner_user_id = auth.uid()
   order by created_at
   limit 1;

  if not found then
    return; -- no venue yet; caller renders the pre-onboarding state
  end if;

  return query
  with local_now as (
    select (now() at time zone v_venue.timezone) as ts
  ),
  scoped as (
    select b.*,
           (b.starts_at at time zone v_venue.timezone)::date as local_date
      from public.bookings b
     where b.venue_id = v_venue.id
  )
  select
    -- Counts only what is actually on today's floor. 'pending' is excluded: an
    -- unanswered request is not a booking, and counting it as one would tell a
    -- venue they have work they have not agreed to.
    (select count(*) from scoped s, local_now l
      where s.local_date = l.ts::date
        and s.status in ('confirmed','arrived','completed'))::integer,

    v_venue.max_groups_per_day,

    (select coalesce(sum(s.party_size), 0) from scoped s, local_now l
      where s.local_date = l.ts::date
        and s.status in ('confirmed','arrived','completed'))::integer,

    -- Earned but not yet released. completed_at is what releases a payout
    -- (20260626120500_payouts.sql), so anything confirmed or arrived is money
    -- the venue is owed and has not been paid.
    (select coalesce(sum(s.payout_amount_cents), 0) from scoped s
      where s.status in ('confirmed','arrived'))::bigint,

    -- Venue-local week, Monday-based to match availability_hours' 0 = Monday.
    (select count(*) from scoped s, local_now l
      where s.status = 'no_show'
        and s.local_date >= (l.ts::date - ((extract(isodow from l.ts)::integer - 1)))
        and s.local_date <= l.ts::date)::integer,

    (select count(*) from scoped s
      where s.status = 'pending'
        and (s.request_expires_at is null or s.request_expires_at > now()))::integer;
end;
$$;

comment on function public.venue_dashboard_kpis is
  'V5 dashboard KPI strip for the calling owner''s venue, computed in the '
  'venue''s own timezone. groups_capacity is NULL when onboarding never '
  'captured it: render unavailable, never a fabricated denominator.';

revoke execute on function public.venue_dashboard_kpis() from public, anon;
grant execute on function public.venue_dashboard_kpis() to authenticated;
