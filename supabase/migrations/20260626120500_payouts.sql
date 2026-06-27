-- ============================================================================
-- Aventure venue app — payouts & money
-- Screen: V9 earnings. Stripe Connect is deferred to first payout (office-hours
-- decision), so stripe_accounts starts 'not_connected'.
-- ============================================================================

-- One Stripe Connect account per venue. Drives the V9 connect-your-bank hero.
create table public.stripe_accounts (
  id                  uuid primary key default gen_random_uuid(),
  venue_id            uuid not null unique references public.venues (id) on delete cascade,
  stripe_account_id   text,
  status              public.stripe_account_status not null default 'not_connected',
  payouts_enabled     boolean not null default false,     -- gates the V9 "Pay out now" button
  connected_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger trg_stripe_accounts_updated_at
  before update on public.stripe_accounts
  for each row execute function public.set_updated_at();

-- Each actual Stripe transfer. Payout is PER BOOKING: released when a booking is
-- marked done (failsafe: a worker auto-releases 24h after starts_at). The V9
-- "by week" grouping is display-only, a query rollup, not a stored period.
-- payout_bookings stays a link table (not 1:1) to leave room for a future batch
-- mode without a schema change.
create table public.payouts (
  id                  uuid primary key default gen_random_uuid(),
  venue_id            uuid not null references public.venues (id) on delete cascade,
  stripe_transfer_id  text,
  amount_cents        integer not null check (amount_cents >= 0),
  status              public.payout_status not null default 'pending',
  initiated_at        timestamptz not null default now(),  -- manual or auto 24h after booking
  paid_at             timestamptz,
  arrives_at          timestamptz,                          -- "2-3 business days"
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index payouts_venue_idx on public.payouts (venue_id);
create index payouts_status_idx on public.payouts (status);

create trigger trg_payouts_updated_at
  before update on public.payouts
  for each row execute function public.set_updated_at();

-- Which bookings a payout settled (line items).
create table public.payout_bookings (
  payout_id    uuid not null references public.payouts (id) on delete cascade,
  booking_id   uuid not null references public.bookings (id) on delete restrict,
  amount_cents integer not null check (amount_cents >= 0),
  primary key (payout_id, booking_id)
);

create index payout_bookings_booking_idx on public.payout_bookings (booking_id);
