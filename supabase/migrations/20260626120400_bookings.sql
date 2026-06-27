-- ============================================================================
-- Aventure venue app — bookings (the core loop)
-- Screens: V7 request, V8 detail, V5 dashboard.
--
-- Shared single project: consumer-side refs (crew_id, crew_leader_user_id,
-- roster.user_id, crew_request_id) are REAL foreign keys into the crew-app
-- tables defined in 20260626120050_shared_consumer.sql. Snapshot columns
-- (crew_leader_name, display_name, party_size, amount_cents) are kept alongside
-- so the venue's record stays stable even as the live crew data changes.
--
-- The response-window columns (request_expires_at, notify_after) are populated
-- by a trigger in 20260626120600_response_windows.sql and scale to how soon the
-- quest is. Nothing here hardcodes a flat timeout.
-- ============================================================================

create table public.bookings (
  id                      uuid primary key default gen_random_uuid(),
  venue_id                uuid not null references public.venues (id) on delete cascade,
  offering_id             uuid not null references public.offerings (id) on delete restrict,

  -- Consumer-side references (snapshots below keep the venue's record stable).
  crew_id                 uuid references public.crews (id) on delete set null,
  crew_leader_user_id     uuid references public.profiles (id) on delete set null,

  confirmation_reference  text unique,                    -- "AVN-7K2Q" (set on accept)
  status                  public.booking_status not null default 'pending',

  -- Schedule (all timestamptz; rendered in venue-local on screen).
  starts_at               timestamptz not null,           -- "Thu Jun 25, 7:30 PM"
  ends_at                 timestamptz,                    -- from offering duration
  arrival_at              timestamptz,                    -- "15 min before" (V8)

  -- Crew snapshot
  party_size              integer not null check (party_size >= 1),
  crew_leader_name        text not null,                  -- "Marcus T."

  -- Money (cents). Founding venues keep every dollar -> commission 0.
  amount_cents            integer not null check (amount_cents >= 0),
  commission_cents        integer not null default 0 check (commission_cents >= 0),
  payout_amount_cents     integer not null check (payout_amount_cents >= 0),

  -- ---- Response window (dynamic; scales to quest proximity) ----
  requested_at            timestamptz not null default now(),  -- doorbell fired / AI matched
  request_expires_at      timestamptz,                    -- computed; NOT requested_at + 10m
  notify_after            timestamptz,                    -- earliest OK time to send the SMS
  responded_at            timestamptz,                    -- accept / decline moment

  -- ---- Fulfilment ----
  arrived_at              timestamptz,                    -- V8 mark-arrived
  -- "done" releases that booking's payout immediately. Failsafe: a worker
  -- auto-releases 24h after starts_at if completed_at is still null. Payout is
  -- per booking; the V9 "by week" grouping is display-only.
  completed_at            timestamptz,

  payment_intent_id       text,                           -- Stripe escrow ref (consumer side)
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

comment on column public.bookings.request_expires_at is
  'Dynamic deadline from compute_response_window(): far-out quests get many hours, '
  'same-evening quests get a short window. Never a fixed 10 minutes.';
comment on column public.bookings.notify_after is
  'Earliest moment to send the doorbell SMS. Far-out quests requested overnight hold '
  'until morning; genuinely soon quests notify immediately.';

create index bookings_venue_starts_idx on public.bookings (venue_id, starts_at);
create index bookings_status_idx       on public.bookings (status);
-- Sweeper: find live offers that just elapsed.
create index bookings_expiry_idx       on public.bookings (request_expires_at)
  where status = 'pending';
-- SMS sender: find pending pings whose quiet-hours hold has lifted.
create index bookings_notify_idx       on public.bookings (notify_after)
  where status = 'pending';

create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- Icon-tagged crew notes (V7 accessibility/dietary, V8 occasion). Typed table
-- rather than fixed columns because the crew follow-up question set grows.
create table public.booking_notes (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  type        public.note_type not null,
  body        text not null,
  created_at  timestamptz not null default now()
);

create index booking_notes_booking_idx on public.booking_notes (booking_id);

-- V8 crew roster: each attendee with a leader flag and an avatar swatch. Snapshot.
create table public.booking_roster (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references public.bookings (id) on delete cascade,
  user_id       uuid references public.profiles (id) on delete set null,
  display_name  text not null,                            -- "Maya R." / "Theo" (snapshot)
  is_leader     boolean not null default false,
  avatar_color  text,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

create index booking_roster_booking_idx on public.booking_roster (booking_id);

-- Backup-routing offers (V7's 10-min-timeout-then-next-venue, made dynamic).
-- One row per venue the matcher pings for a crew request, in rank order. The
-- accepted offer materialises the confirmed booking above.
--
-- quest_starts_at is denormalised from the (consumer-side) crew request so the
-- response-window trigger can scale this offer's window without a cross-app join.
create table public.booking_offers (
  id               uuid primary key default gen_random_uuid(),
  crew_request_id  uuid not null references public.crew_requests (id) on delete cascade,
  venue_id         uuid not null references public.venues (id) on delete cascade,
  offering_id      uuid not null references public.offerings (id) on delete restrict,
  quest_starts_at  timestamptz not null,                  -- the quest time being offered
  rank             integer not null check (rank >= 1),    -- 1 = first choice, then backups
  status           public.offer_status not null default 'offered',

  -- ---- Response window (dynamic; same model as bookings) ----
  offered_at       timestamptz not null default now(),
  expires_at       timestamptz,                           -- computed; scales to quest proximity
  notify_after     timestamptz,                           -- earliest OK time to ping this venue
  responded_at     timestamptz,

  created_at       timestamptz not null default now(),
  constraint booking_offers_unique_rank unique (crew_request_id, venue_id)
);

create index booking_offers_request_rank_idx on public.booking_offers (crew_request_id, rank);
create index booking_offers_expiry_idx on public.booking_offers (expires_at)
  where status = 'offered';
create index booking_offers_notify_idx on public.booking_offers (notify_after)
  where status = 'offered';
