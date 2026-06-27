-- ============================================================================
-- Aventure venue app — venue core + access
-- Screens: V0 auth, V1 basics, V4 done, V5/V6/V9 state toggles.
-- ============================================================================

-- The venue spine. One owner per venue at launch (multi-staff is out of scope).
create table public.venues (
  id                       uuid primary key default gen_random_uuid(),
  owner_user_id            uuid not null references auth.users (id) on delete cascade,

  -- V1 basics
  name                     text not null,
  venue_type               public.venue_type not null,
  venue_type_other         text,                         -- only when venue_type = 'other'
  contact_name             text not null,

  -- Doorbell SMS (V1 "Verify number")
  doorbell_phone           text not null,
  doorbell_verified        boolean not null default false,
  doorbell_verified_at     timestamptz,

  -- Address: raw typeahead string + structured fields from Places geocode.
  address_raw              text,
  address_line1            text,
  city                     text,
  region                   text,
  postal_code              text,
  lat                      numeric(9,6),                 -- feeds AI matching by location
  lng                      numeric(9,6),

  -- Local time is load-bearing: V5/V7/V8 render times in venue-local, and the
  -- response-window + availability logic both convert through this zone.
  timezone                 text not null default 'America/New_York',

  -- Founding-cohort economics
  is_founding              boolean not null default true,
  commission_rate          numeric(5,4) not null default 0,  -- 0 for founding venues

  -- V6/V10 "pause new bookings" toggle
  accepting_bookings       boolean not null default true,

  onboarding_completed_at  timestamptz,                  -- set at V4
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),

  constraint venue_type_other_present
    check (venue_type <> 'other' or venue_type_other is not null)
);

comment on column public.venues.timezone is
  'IANA tz (e.g. America/New_York). Used by compute_response_window and booking_within_availability.';

create index venues_owner_idx on public.venues (owner_user_id);

create trigger trg_venues_updated_at
  before update on public.venues
  for each row execute function public.set_updated_at();

-- Is the current authenticated user the owner of this venue?
-- Used by RLS on every venue-scoped table. SECURITY DEFINER so the policy can
-- read venues regardless of the caller's own RLS view. Defined here (not in the
-- helpers migration) because a LANGUAGE sql body is validated at creation time
-- and needs public.venues to already exist.
create or replace function public.owns_venue(p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.venues v
    where v.id = p_venue_id
      and v.owner_user_id = auth.uid()
  );
$$;

-- Founding-cohort invite links. Ryan sends a unique link with the venue name
-- pre-filled and notes the venue's current booking system at recruitment.
-- Pre-signup data: not owner-scoped, managed by the service role only.
create table public.venue_invites (
  id                       uuid primary key default gen_random_uuid(),
  token                    text not null unique,
  venue_name               text not null,                -- pre-fills V0a / V1
  email                    text,
  current_booking_system   text,                         -- Ryan's recruitment note
  recruited_by             text,                         -- Ryan / Amogh
  status                   public.invite_status not null default 'sent',
  venue_id                 uuid references public.venues (id) on delete set null,
  created_at               timestamptz not null default now(),
  accepted_at              timestamptz
);

create index venue_invites_status_idx on public.venue_invites (status);
