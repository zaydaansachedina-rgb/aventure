-- ============================================================================
-- Aventure — local development seed data (venue side)
-- Applied by `supabase db reset` after all migrations.
--
-- Tells one coherent story so every screen has something to render:
--   * The Vault (NYC escape room, fully onboarded, founding cohort)
--   * Summit Boulders (NYC bouldering gym, founding cohort)
--   * a crew ("Weekend Warriors") with a live quest-match request
--   * one LIVE doorbell booking (status 'pending' — the V7 request screen)
--   * one COMPLETED booking with a released payout (V8 detail / V9 earnings)
--   * a backup offer routed to a second venue (V7 timeout-then-next-venue)
--   * founding-cohort invites (one accepted, one still out with a prospect)
--
-- All timestamps are written in venue-local time (America/New_York, -04 in July)
-- so they fall inside the seeded availability hours and pass the guard trigger.
-- request_expires_at / notify_after are left for the triggers to compute.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Auth users. On Supabase, profiles/venues FK into auth.users. A minimal
-- (id, email) insert is enough for local dev; Supabase Auth fills the rest in
-- real signups. If your Supabase version rejects this, add the columns it asks
-- for (aud, role, ...) — the rest of the seed does not depend on them.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@thevault.test'),     -- Vault owner
  ('00000000-0000-0000-0000-0000000000a2', 'owner@summitboulders.test'),-- Summit owner
  ('00000000-0000-0000-0000-0000000000b1', 'marcus@crew.test'),        -- crew leader
  ('00000000-0000-0000-0000-0000000000b2', 'maya@crew.test'),
  ('00000000-0000-0000-0000-0000000000b3', 'theo@crew.test');

-- ---------------------------------------------------------------------------
-- Consumer side (crew-app owned; minimal here, just enough for the FKs).
-- ---------------------------------------------------------------------------
-- These rows already exist by the time this runs. trg_auth_users_create_profile
-- (20260723000000_auth_profiles_bootstrap.sql) fires on every auth.users insert
-- and creates a minimal profiles row, so a plain INSERT here collides on
-- profiles_pkey and aborts the entire seed. Upsert the display names onto the
-- rows the trigger already made, which is also what the real signup flow does.
insert into public.profiles (id, first_name, last_initial, avatar_url) values
  ('00000000-0000-0000-0000-0000000000b1', 'Marcus', 'T', null),
  ('00000000-0000-0000-0000-0000000000b2', 'Maya',   'R', null),
  ('00000000-0000-0000-0000-0000000000b3', 'Theo',   'K', null)
on conflict (id) do update
  set first_name   = excluded.first_name,
      last_initial = excluded.last_initial;

insert into public.crews (id, name, leader_user_id) values
  ('00000000-0000-0000-0000-0000000000e1', 'Weekend Warriors', '00000000-0000-0000-0000-0000000000b1');

-- Marcus (leader) is backfilled into crew_members automatically by the
-- crew_members migration's own backfill INSERT — only Maya and Theo need
-- seeding here explicitly.
insert into public.crew_members (crew_id, member_id, role) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b2', 'member'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b3', 'member')
on conflict (crew_id, member_id) do nothing;

-- ---------------------------------------------------------------------------
-- Time in this seed is RELATIVE, never absolute.
--
-- It used to be hardcoded (starts_at = 2026-07-10). Every one of those moments
-- is now in the past, so a seeded database rendered the venue app as a product
-- with no bookings: zero KPIs, an empty week grid, and no doorbell to answer.
-- The mock data layer used relative offsets precisely to avoid that, and the
-- seed has to do the same or it stops telling its own story the day after it
-- is written.
--
-- vlocal(days, hours) = that wall-clock hour, N days from today, in The Vault's
-- timezone. Bounded to this seed; not part of the app's schema.
-- ---------------------------------------------------------------------------
create or replace function pg_temp.vlocal(p_days integer, p_hours numeric)
returns timestamptz
language sql stable as $$
  select (date_trunc('day', now() at time zone 'America/New_York')
          + make_interval(days => p_days)
          + make_interval(mins => (p_hours * 60)::integer))
         at time zone 'America/New_York';
$$;

-- The crew's live quest-match request (the AI fans this out into offers).
insert into public.crew_requests (id, crew_id, starts_at, party_size, status) values
  ('00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000e1',
   pg_temp.vlocal(2, 19), 4, 'matching');

-- ---------------------------------------------------------------------------
-- Venues
-- ---------------------------------------------------------------------------
insert into public.venues
  (id, owner_user_id, name, venue_type, contact_name, doorbell_phone,
   doorbell_verified, doorbell_verified_at, address_raw, address_line1, city,
   region, postal_code, lat, lng, timezone, is_founding, accepting_bookings,
   onboarding_completed_at)
values
  ('00000000-0000-0000-0000-0000000000c1',
   '00000000-0000-0000-0000-0000000000a1',
   'The Vault', 'escape_room', 'Dana Cole', '+12125550148',
   true, '2026-06-15 10:05:00-04',
   '88 Greenpoint Ave, Brooklyn, NY', '88 Greenpoint Ave', 'Brooklyn',
   'NY', '11222', 40.730610, -73.951242, 'America/New_York', true, true,
   '2026-06-15 10:20:00-04'),
  ('00000000-0000-0000-0000-0000000000c2',
   '00000000-0000-0000-0000-0000000000a2',
   'Summit Boulders', 'bouldering_gym', 'Priya Nair', '+12125550172',
   true, '2026-06-16 14:30:00-04',
   '210 Court St, Brooklyn, NY', '210 Court St', 'Brooklyn',
   'NY', '11201', 40.686640, -73.992760, 'America/New_York', true, true,
   '2026-06-16 14:45:00-04');

-- ---------------------------------------------------------------------------
-- Offerings (money in integer cents)
-- ---------------------------------------------------------------------------
insert into public.offerings
  (id, venue_id, name, capacity, duration_minutes, sort_order)
values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1',
   'The Lost Vault', 6, 60, 0),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c1',
   'Prison Break',   8, 60, 1),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c2',
   'Group Climb Session', 10, 120, 0);

-- All three bases and both required/optional are seeded on purpose, because a
-- seed that only exercised one shape would let a bug in the others ship unseen.
--
-- The gym is the interesting one and the reason this table exists: a day pass
-- plus a rental the crew may or may not need. It is the case that has no single
-- correct price, and it should be sitting in front of anyone who opens the app.
--
-- The escape rooms are per_group, which is NOT "one flat charge" -- it is
-- ceil(party_size / capacity). A party of 10 at The Lost Vault (capacity 6)
-- books two rooms and pays 18000, not 9000.
insert into public.offering_price_items
  (offering_id, name, amount_cents, basis, is_required, condition_note, sort_order)
values
  ('00000000-0000-0000-0000-0000000000d1', 'Room booking', 9000, 'per_group', true, null, 0),
  ('00000000-0000-0000-0000-0000000000d2', 'Room booking', 8000, 'per_group', true, null, 0),
  ('00000000-0000-0000-0000-0000000000d3', 'Day pass',     1200, 'per_person', true, null, 0),
  ('00000000-0000-0000-0000-0000000000d3', 'Shoe rental',   600, 'per_person', false,
   'Waived if they bring their own shoes.', 1);

-- ---------------------------------------------------------------------------
-- Availability — Layer 1 (weekly hours). 0 = Monday ... 6 = Sunday.
-- Both venues open 11:00-23:00 every day so the seeded bookings/offers pass
-- the closed-hours guard regardless of weekday.
-- ---------------------------------------------------------------------------
insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
select v.id, d.dow, time '11:00', time '23:00'
from (values
  ('00000000-0000-0000-0000-0000000000c1'::uuid),
  ('00000000-0000-0000-0000-0000000000c2'::uuid)
) as v(id)
cross join (values (0),(1),(2),(3),(4),(5),(6)) as d(dow);

-- A holiday override: The Vault is closed July 4.
insert into public.availability_overrides (venue_id, date, is_closed, reason) values
  ('00000000-0000-0000-0000-0000000000c1', (pg_temp.vlocal(9, 0))::date, true, 'Holiday closure');

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------

-- (1) LIVE doorbell: crew booked a quest ~12 days out; venue has not responded.
--     The trigger computes request_expires_at (9am tomorrow tier) + notify_after.
insert into public.bookings
  (id, venue_id, offering_id, crew_id, crew_leader_user_id, confirmation_reference,
   status, starts_at, ends_at, party_size, crew_leader_name,
   amount_cents, commission_cents, payout_amount_cents, requested_at)
values
  ('00000000-0000-0000-0000-000000000010',
   '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1',
   '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b1',
   null, 'pending',
   pg_temp.vlocal(2, 19), pg_temp.vlocal(2, 20),
   4, 'Marcus T.', 9000, 0, 9000, now() - interval '2 hours');

-- (2) COMPLETED last week, payout already released (drives V9 earnings totals).
insert into public.bookings
  (id, venue_id, offering_id, crew_id, crew_leader_user_id, confirmation_reference,
   status, starts_at, ends_at, arrival_at, party_size, crew_leader_name,
   amount_cents, commission_cents, payout_amount_cents,
   requested_at, responded_at, arrived_at, completed_at)
values
  ('00000000-0000-0000-0000-000000000020',
   '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d2',
   '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b1',
   'AVN-3M8P', 'completed',
   pg_temp.vlocal(-1, 18), pg_temp.vlocal(-1, 19), pg_temp.vlocal(-1, 17.75),
   8, 'Marcus T.', 8000, 0, 8000,
   pg_temp.vlocal(-3, 12), pg_temp.vlocal(-3, 12.15),
   pg_temp.vlocal(-1, 17.77), pg_temp.vlocal(-1, 19.08));

-- Crew notes on the live booking (V7 icons: accessibility, occasion).
insert into public.booking_notes (booking_id, type, body) values
  ('00000000-0000-0000-0000-000000000010', 'accessibility', 'One guest uses a wheelchair, so step-free entry is needed.'),
  ('00000000-0000-0000-0000-000000000010', 'occasion',      'Birthday celebration for Maya.');

-- Roster snapshot for the live booking (V8). Three are app users; one is a +1.
insert into public.booking_roster (booking_id, user_id, display_name, is_leader, avatar_color, sort_order) values
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-0000000000b1', 'Marcus T.', true,  '#E2693E', 0),
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-0000000000b2', 'Maya R.',   false, '#2D6A4F', 1),
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-0000000000b3', 'Theo K.',   false, '#3D8060', 2),
  ('00000000-0000-0000-0000-000000000010', null,                                   'Guest',     false, '#7A6E68', 3);

-- ---------------------------------------------------------------------------
-- Backup-routing offer: the matcher pinged Summit Boulders as rank-2 for the
-- same quest request. Trigger computes the offer's expires_at + notify_after.
-- ---------------------------------------------------------------------------
insert into public.booking_offers
  (id, crew_request_id, venue_id, offering_id, quest_starts_at, rank, status, offered_at)
values
  ('00000000-0000-0000-0000-000000000031',
   '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c2',
   '00000000-0000-0000-0000-0000000000d3', pg_temp.vlocal(2, 19), 2, 'offered',
   now() - interval '2 hours');

-- ---------------------------------------------------------------------------
-- Payouts. The Vault connected Stripe; Summit has not yet (deferred to first
-- payout, per the office-hours decision).
-- ---------------------------------------------------------------------------
insert into public.stripe_accounts
  (id, venue_id, stripe_account_id, status, payouts_enabled, connected_at)
values
  ('00000000-0000-0000-0000-000000000041', '00000000-0000-0000-0000-0000000000c1',
   'acct_demo_vault', 'connected', true, '2026-06-19 09:00:00-04'),
  ('00000000-0000-0000-0000-000000000042', '00000000-0000-0000-0000-0000000000c2',
   null, 'not_connected', false, null);

-- The released payout for the completed booking.
insert into public.payouts
  (id, venue_id, stripe_transfer_id, amount_cents, status, initiated_at, paid_at, arrives_at)
values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c1',
   'tr_demo_0001', 8000, 'paid',
   pg_temp.vlocal(-1, 19.08), pg_temp.vlocal(1, 11), pg_temp.vlocal(1, 0));

insert into public.payout_bookings (payout_id, booking_id, amount_cents) values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000020', 8000);

-- ---------------------------------------------------------------------------
-- Founding-cohort invites (Ryan/Amogh recruitment).
-- ---------------------------------------------------------------------------
insert into public.venue_invites
  (token, venue_name, email, current_booking_system, recruited_by, status, venue_id, accepted_at)
values
  ('inv_vault_founding', 'The Vault', 'owner@thevault.test', 'Resova', 'Ryan',
   'accepted', '00000000-0000-0000-0000-0000000000c1', '2026-06-15 09:55:00-04'),
  ('inv_hatchet_pending', 'Hatchet Alley', 'hello@hatchetalley.test', 'FareHarbor', 'Amogh',
   'sent', null, null);
