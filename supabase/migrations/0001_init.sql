-- Aventure initial schema
-- Mirrors the domain types in packages/shared/src/types.ts

create extension if not exists "pgcrypto";

-- Enums -------------------------------------------------------------------
create type user_role as enum ('crew', 'venue', 'admin');

create type crew_skill as enum (
  'audio', 'lighting', 'stage', 'security', 'bar', 'front_of_house'
);

create type booking_status as enum (
  'draft', 'requested', 'confirmed', 'in_progress', 'completed', 'cancelled'
);

-- Tables ------------------------------------------------------------------
create table users (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  full_name   text not null,
  role        user_role not null,
  created_at  timestamptz not null default now()
);

create table venues (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references users (id) on delete cascade,
  name        text not null,
  description text,
  address     text not null,
  city        text not null,
  capacity    integer not null check (capacity >= 0),
  created_at  timestamptz not null default now()
);

create table crew_members (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users (id) on delete cascade,
  display_name text not null,
  skills       crew_skill[] not null default '{}',
  hourly_rate  numeric(10, 2) not null check (hourly_rate >= 0),
  bio          text
);

create table bookings (
  id         uuid primary key default gen_random_uuid(),
  venue_id   uuid not null references venues (id) on delete cascade,
  crew_id    uuid not null references crew_members (id) on delete cascade,
  status     booking_status not null default 'draft',
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  notes      text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- Indexes -----------------------------------------------------------------
create index venues_owner_id_idx on venues (owner_id);
create index crew_members_user_id_idx on crew_members (user_id);
create index bookings_venue_id_idx on bookings (venue_id);
create index bookings_crew_id_idx on bookings (crew_id);
create index bookings_status_idx on bookings (status);
