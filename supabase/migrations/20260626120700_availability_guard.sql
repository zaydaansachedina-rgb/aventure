-- ============================================================================
-- Aventure venue app — availability guard
--
-- Item 4: the AI must never offer a slot outside the venue's availability_hours
-- / overrides, so a closed-hours booking never reaches a sleeping venue at all.
-- This is more than a comment: a BEFORE INSERT trigger rejects any booking or
-- offer whose start (and end, if known) falls outside the venue's open window.
--
-- A plain CHECK constraint can't express this (it needs cross-table lookups),
-- so it lives in a function + trigger.
--
-- Caveat: compares venue-local clock times, so it assumes a session does not
-- cross midnight. Escape-room / axe / arcade sessions are short, so this holds.
-- ============================================================================

create or replace function public.booking_within_availability(
  p_venue_id  uuid,
  p_starts_at timestamptz,
  p_ends_at   timestamptz
)
returns boolean
language plpgsql
stable
as $$
declare
  v_tz          text;
  v_local_start timestamp;
  v_local_end   timestamp;
  v_date        date;
  v_start_t     time;
  v_end_t       time;
  v_dow         int;          -- 0 = Monday ... 6 = Sunday (our convention)
  v_ovr         record;
  v_has_hours   boolean;
  v_ok          boolean;
begin
  select timezone into v_tz from public.venues where id = p_venue_id;
  v_tz := coalesce(v_tz, 'UTC');

  v_local_start := p_starts_at at time zone v_tz;
  v_local_end   := coalesce(p_ends_at, p_starts_at) at time zone v_tz;
  v_date    := v_local_start::date;
  v_start_t := v_local_start::time;
  v_end_t   := v_local_end::time;
  v_dow     := extract(isodow from v_local_start)::int - 1;  -- isodow 1..7 -> 0..6

  -- 1) A date override wins for that calendar day.
  select * into v_ovr
    from public.availability_overrides
   where venue_id = p_venue_id and date = v_date
   limit 1;

  if found then
    if v_ovr.is_closed then
      return false;
    end if;
    return v_ovr.opens_at <= v_start_t and v_end_t <= v_ovr.closes_at;
  end if;

  -- 2) No override: fall back to the standard week.
  select exists (
    select 1 from public.availability_hours where venue_id = p_venue_id
  ) into v_has_hours;

  -- Hours not configured yet (mid-onboarding / seed data): cannot validate, allow.
  if not v_has_hours then
    return true;
  end if;

  select exists (
    select 1
    from public.availability_hours h
    where h.venue_id = p_venue_id
      and h.day_of_week = v_dow
      and h.opens_at <= v_start_t
      and v_end_t <= h.closes_at
  ) into v_ok;

  return v_ok;
end;
$$;

comment on function public.booking_within_availability is
  'True iff the slot falls inside the venue open window (override beats weekly '
  'hours). Allows when no hours are configured yet. Enforced by guard triggers.';

-- ---- Guard: reject bookings outside availability ----
create or replace function public.bookings_guard_availability()
returns trigger
language plpgsql
as $$
begin
  if not public.booking_within_availability(new.venue_id, new.starts_at, new.ends_at) then
    raise exception
      'Booking at % is outside venue % availability (closed hours)', new.starts_at, new.venue_id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger trg_bookings_guard_availability
  before insert on public.bookings
  for each row execute function public.bookings_guard_availability();

-- ---- Guard: reject offers outside availability (stop the ping at the source) ----
create or replace function public.offers_guard_availability()
returns trigger
language plpgsql
as $$
begin
  if not public.booking_within_availability(new.venue_id, new.quest_starts_at, null) then
    raise exception
      'Offer for % is outside venue % availability (closed hours)', new.quest_starts_at, new.venue_id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger trg_offers_guard_availability
  before insert on public.booking_offers
  for each row execute function public.offers_guard_availability();
