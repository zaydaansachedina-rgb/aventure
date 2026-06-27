-- ============================================================================
-- Aventure venue app — offerings
-- Screens: V2 offerings, V10 settings (inline edit + add/remove).
-- ============================================================================

-- One experience a venue runs. V2 captures name + price + capacity + duration.
-- duration_minutes drives the V5 calendar session length and bookings.ends_at;
-- it is now a captured, required field on V2 onboarding.
create table public.offerings (
  id                 uuid primary key default gen_random_uuid(),
  venue_id           uuid not null references public.venues (id) on delete cascade,
  name               text not null,                       -- "The Lost Vault"
  group_price_cents  integer not null check (group_price_cents > 0),
  capacity           integer not null check (capacity >= 1),
  duration_minutes   integer not null check (duration_minutes > 0),
  is_active          boolean not null default true,       -- soft delete: bookings keep history
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index offerings_venue_idx on public.offerings (venue_id) where is_active;

create trigger trg_offerings_updated_at
  before update on public.offerings
  for each row execute function public.set_updated_at();

-- Implied, dormant until slot-entry is designed (V3 note: "the exact start times
-- come from each offering"). Slot-based venues (escape rooms) book specific
-- start times rather than free ranges. No screen captures these yet.
create table public.offering_slots (
  id           uuid primary key default gen_random_uuid(),
  offering_id  uuid not null references public.offerings (id) on delete cascade,
  day_of_week  smallint check (day_of_week between 0 and 6),  -- null = every open day; 0 = Monday
  start_time   time not null,
  created_at   timestamptz not null default now()
);

create index offering_slots_offering_idx on public.offering_slots (offering_id);
