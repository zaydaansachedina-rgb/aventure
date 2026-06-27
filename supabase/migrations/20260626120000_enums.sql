-- ============================================================================
-- Aventure venue app — enum types
-- ============================================================================

-- V1 venue type select (+ "other" free text on the venue row).
create type public.venue_type as enum (
  'escape_room',
  'bouldering_gym',
  'axe_throwing',
  'arcade',
  'other'
);

-- Founding-cohort invite link state (Ryan's recruitment links).
create type public.invite_status as enum (
  'sent',
  'accepted',
  'expired'
);

-- Booking lifecycle: doorbell offer (pending) -> confirmed -> arrived -> done,
-- plus the terminal off-ramps surfaced in V5/V7/V8.
create type public.booking_status as enum (
  'pending',     -- offer is live, venue has not responded (V7)
  'confirmed',   -- venue accepted (V8)
  'declined',    -- venue declined
  'expired',     -- response window elapsed, routed to a backup
  'arrived',     -- crew checked in (V8 mark-arrived)
  'completed',   -- session wrapped / marked done -> payout releases
  'no_show',     -- crew never showed (cost falls on the crew)
  'cancelled'    -- cancelled upstream by the crew
);

-- V7/V8 crew notes (icon-tagged), sourced from the crew's follow-up answers.
create type public.note_type as enum (
  'accessibility',
  'dietary',
  'occasion',
  'other'
);

-- Backup-routing offer state (one row per venue the matcher pings, in rank order).
create type public.offer_status as enum (
  'offered',
  'accepted',
  'declined',
  'expired',
  'skipped'
);

-- V9 Stripe Connect hero states (connect-your-bank is deferred to first payout).
create type public.stripe_account_status as enum (
  'not_connected',
  'pending',
  'connected',
  'restricted'
);

-- V9 payout pills.
create type public.payout_status as enum (
  'pending',
  'in_transit',
  'paid',
  'failed'
);
