-- ============================================================================
-- Aventure — shared consumer-side tables (crew app)
--
-- Decision: ONE Supabase project shared by the venue and crew apps, with real
-- foreign keys. The venue tables reference crews / profiles / crew_requests, so
-- those must exist in the same schema.
--
-- These are CANONICAL-BUT-MINIMAL definitions owned by the crew app. They carry
-- only what the venue side needs to point at; the crew app extends them (survey
-- answers, compatibility, quest history, budget, etc.). If the crew app already
-- defines these in the shared project, drop this migration and keep only the FKs.
-- ============================================================================

-- One row per user (keyed to Supabase Auth). Venue screens read "Maya R." etc.
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  first_name    text,
  last_initial  text,
  avatar_url    text,
  created_at    timestamptz not null default now()
);

-- A crew. Venue screens read the leader and group size off a booking snapshot,
-- but the FK lets a booking resolve back to the live crew when needed.
create table public.crews (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  leader_user_id  uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

-- A crew's quest-match request. The AI fans this out into ranked booking_offers;
-- the quest time lives here and is denormalised onto offers/bookings.
create table public.crew_requests (
  id          uuid primary key default gen_random_uuid(),
  crew_id     uuid not null references public.crews (id) on delete cascade,
  starts_at   timestamptz not null,
  party_size  integer check (party_size >= 1),
  status      text not null default 'matching',
  created_at  timestamptz not null default now()
);

create index crews_leader_idx on public.crews (leader_user_id);
create index crew_requests_crew_idx on public.crew_requests (crew_id);

-- Enable RLS so these aren't exposed wide-open via PostgREST. Policies are owned
-- by the crew app (none here = deny to anon/authenticated; service role bypasses,
-- and FK checks from the venue side run regardless of RLS).
alter table public.profiles      enable row level security;
alter table public.crews         enable row level security;
alter table public.crew_requests enable row level security;
