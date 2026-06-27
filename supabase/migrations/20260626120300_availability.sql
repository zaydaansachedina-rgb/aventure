-- ============================================================================
-- Aventure venue app — availability (Layer 1 of the 3-layer model)
-- Screens: V3 availability, V6 calendar/blocking, V10 settings.
-- Day-of-week convention: 0 = Monday ... 6 = Sunday (matches V3's row order).
-- ============================================================================

-- Standard weekly hours. One row per open time-range, so a day can hold split
-- shifts (V3 "Add hours"). A day with zero rows = closed (the per-day toggle off).
create table public.availability_hours (
  id           uuid primary key default gen_random_uuid(),
  venue_id     uuid not null references public.venues (id) on delete cascade,
  day_of_week  smallint not null check (day_of_week between 0 and 6),
  opens_at     time not null,
  closes_at    time not null,
  created_at   timestamptz not null default now(),
  constraint availability_hours_order check (closes_at > opens_at)
);

create index availability_hours_venue_dow_idx
  on public.availability_hours (venue_id, day_of_week);

-- Date overrides (V3) and calendar date-blocking (V6) are the same concept:
-- a specific calendar date that beats the weekly hours. One row per date.
create table public.availability_overrides (
  id          uuid primary key default gen_random_uuid(),
  venue_id    uuid not null references public.venues (id) on delete cascade,
  date        date not null,
  is_closed   boolean not null,
  opens_at    time,                                       -- set only when not closed
  closes_at   time,
  reason      text,                                       -- holiday / private event (optional)
  created_at  timestamptz not null default now(),
  constraint availability_overrides_unique unique (venue_id, date),
  constraint availability_overrides_hours
    check (is_closed or (opens_at is not null and closes_at is not null and closes_at > opens_at))
);

create index availability_overrides_venue_date_idx
  on public.availability_overrides (venue_id, date);
