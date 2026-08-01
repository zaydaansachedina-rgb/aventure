-- ============================================================================
-- Aventure venue app — onboarding persistence
--
-- Until now the onboarding wizard (apps/venue/src/onboarding/OnboardingWizard.tsx)
-- ended in a 600ms setTimeout that wrote nothing; the draft lived in
-- localStorage. Nothing in the repo could create a venues row. That makes the
-- whole authenticated app unreachable: a signed-up owner has no venue, so any
-- "onboarding_completed_at is null -> /onboarding" route rule sends them to a
-- wizard that cannot complete, forever.
--
-- A venue is three tables (venues + offerings + availability_hours) that must
-- appear together or not at all. PostgREST has no client-side transaction, so
-- this is a single SECURITY DEFINER function rather than three client inserts.
--
-- Also adds venues.max_groups_per_day, which the wizard has collected all along
-- (OnboardingDraft.maxGroupsPerNight, validated as required in validation.ts)
-- with nowhere to store it. Its absence is why the dashboard KPI strip
-- currently divides by a hardcoded 60 (apps/venue/src/data/repo.ts) to produce
-- an occupancy percentage no venue owner would recognise as their own.
-- ============================================================================

-- ---- The missing capacity column --------------------------------------------
-- Groups per day, not seats: it is what the wizard asks for and what a venue
-- owner actually knows about their own operation. Nullable because every venue
-- created before this migration has no value for it, and a fabricated default
-- is exactly the problem this replaces.
alter table public.venues
  add column if not exists max_groups_per_day integer
    check (max_groups_per_day is null or max_groups_per_day >= 1);

comment on column public.venues.max_groups_per_day is
  'Groups (not seats) this venue can take in a day, captured at onboarding. '
  'Denominator for the V5 occupancy KPI. NULL means never captured -- render '
  'the KPI as unavailable rather than substituting a guess.';

-- The owner may edit this from V10 settings; it is operational, not economic,
-- so it belongs in the authenticated column grant established by
-- 20260731000000_venue_write_hardening.sql.
grant update (max_groups_per_day) on public.venues to authenticated;

-- ---- Atomic draft -> canonical promotion ------------------------------------
-- SECURITY DEFINER because it writes three owner-scoped tables in one
-- transaction and sets owner_user_id itself. The caller never supplies the
-- owner: it is always auth.uid(), so this cannot be used to create a venue
-- against someone else's account.
create or replace function public.create_venue_from_onboarding(
  p_name                 text,
  p_venue_type           public.venue_type,
  p_contact_name         text,
  p_doorbell_phone       text,
  p_offering_name        text,
  p_group_price_cents    integer,
  p_capacity             integer,
  p_duration_minutes     integer,
  p_open_days            smallint[],
  p_opens_at             time,
  p_closes_at            time,
  p_venue_type_other     text default null,
  p_address_raw          text default null,
  p_timezone             text default 'America/Toronto',
  p_max_groups_per_day   integer default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_venue_id uuid;
  v_day      smallint;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- One venue per owner at launch; multi-venue is out of scope (product-spec
  -- Phase 3). Without this guard a double-submit -- a double-clicked "Finish
  -- setup", or a resumed localStorage draft after the first submit succeeded --
  -- silently creates a second venue, and getVenue() would then pick one at
  -- random.
  if exists (select 1 from public.venues where owner_user_id = v_uid) then
    raise exception 'venue already exists for this account'
      using errcode = '23505';
  end if;

  if p_open_days is null or cardinality(p_open_days) = 0 then
    raise exception 'at least one open day is required' using errcode = '22023';
  end if;

  if p_closes_at <= p_opens_at then
    raise exception 'closing time must be after opening time'
      using errcode = '22023';
  end if;

  insert into public.venues (
    owner_user_id, name, venue_type, venue_type_other, contact_name,
    doorbell_phone, address_raw, timezone, max_groups_per_day,
    onboarding_completed_at
  ) values (
    v_uid, p_name, p_venue_type, p_venue_type_other, p_contact_name,
    p_doorbell_phone, p_address_raw, coalesce(p_timezone, 'America/Toronto'),
    p_max_groups_per_day, now()
  )
  returning id into v_venue_id;

  insert into public.offerings (
    venue_id, name, group_price_cents, capacity, duration_minutes
  ) values (
    v_venue_id, p_offering_name, p_group_price_cents, p_capacity, p_duration_minutes
  );

  -- One row per open day. day_of_week is 0 = Monday .. 6 = Sunday, matching
  -- 20260626120300_availability.sql and the V3 row order. A day with no row is
  -- closed, which is how the wizard's day toggles are meant to read.
  foreach v_day in array p_open_days loop
    if v_day < 0 or v_day > 6 then
      raise exception 'day_of_week out of range: %', v_day using errcode = '22023';
    end if;
    insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
    values (v_venue_id, v_day, p_opens_at, p_closes_at);
  end loop;

  return v_venue_id;
end;
$$;

comment on function public.create_venue_from_onboarding is
  'Atomically promotes the onboarding draft to venues + offerings + '
  'availability_hours. Owner is always auth.uid(); the caller cannot supply it. '
  'Raises 23505 if this account already has a venue.';

-- Postgres grants EXECUTE to PUBLIC by default on function creation, which
-- would leave this callable by anon. Same hardening pattern as
-- 20260722234000_advisor_hardening.sql and 20260723000000_auth_profiles_bootstrap.sql.
revoke execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer
) from public, anon;

grant execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer
) to authenticated;
