-- ============================================================================
-- Aventure venue app — write-surface hardening
--
-- 20260626120800_rls.sql scopes every venue-side policy to the owning venue,
-- which is correct as far as it goes: owner A never sees owner B's rows. What
-- it does not do is constrain what an owner may write to their OWN rows. The
-- policies are table-wide (`for update`, `for all`) with no column list, and
-- Supabase grants `authenticated` privileges on every column by default, so
-- the row filter is the only boundary that exists today.
--
-- That was harmless while `apps/venue` had no Supabase client. It stops being
-- harmless the moment a session lands in that browser: every statement below
-- was reachable from the devtools console as a one-line PostgREST call.
--
--   S1  bookings: an owner could set their own payout_amount_cents, then set
--       completed_at -- documented in 20260626120500_payouts.sql as the trigger
--       that releases that booking's payout. Self-service payout at an
--       attacker-chosen amount. They could also forge confirmation_reference
--       (a UNIQUE column) and extend their own request_expires_at past the
--       backup-routing deadline.
--   S2  stripe_accounts: `for all` let an owner set status = 'connected' and
--       payouts_enabled = true, the gate on the V9 "Pay out now" button.
--   S3  venues: an owner could zero their own commission_rate, self-promote
--       into the founding cohort, and self-verify their doorbell number.
--   S4  bookings exposed crew_id. crew_members_insert (20260722100200) lets any
--       authenticated user self-join a crew whose id they know, which then
--       satisfies profiles_select_crewmates (20260722235000) and exposes crew
--       members' names, avatars, and date_of_birth. The TODO at
--       20260722100200_crew_rls.sql:52-60 says to close this before any
--       discoverable-crew-id feature ships. The venue app is that feature: it
--       is the first surface that hands a crew id to a party outside the crew.
--
-- Approach: column-level GRANTs rather than a before-update trigger. The grant
-- is declarative, visible in \dp, and enforced by Postgres itself, so there is
-- no function body to keep in sync with the column list. A trigger would be
-- belt-and-braces over a boundary Postgres already enforces.
--
-- service_role is unaffected throughout -- it bypasses RLS and holds its own
-- grants, which is how the matching engine, SMS worker, and payout worker are
-- expected to write these tables.
--
-- Verified by supabase/tests/venue-rls.test.mjs (PGlite): every assertion in
-- that file fails against the schema as it stood before this migration.
--
-- Idempotent: safe to re-run.
-- ============================================================================

-- ---- S1 + S4: bookings ------------------------------------------------------
-- SELECT: the venue app's BookingSummary / BookingDetail view models
-- (apps/venue/src/data/repo.ts) read only the snapshot columns. crew_id,
-- crew_leader_user_id, payment_intent_id and commission_cents are consumer-side
-- or economic fields the venue never renders.
revoke select on public.bookings from authenticated, anon;
grant select (
  id, venue_id, offering_id, confirmation_reference, status,
  starts_at, ends_at, arrival_at,
  party_size, crew_leader_name,
  amount_cents, payout_amount_cents,
  requested_at, request_expires_at, responded_at,
  arrived_at, completed_at,
  created_at, updated_at
) on public.bookings to authenticated;

-- UPDATE: the venue's four legitimate actions are accept/decline (status +
-- responded_at), mark-arrived, and mark-done. Money, schedule, routing
-- deadlines, and the confirmation reference are engine-owned.
--
-- Note: this grant is the interim boundary. Step 3 of
-- docs/venue-supabase-build-plan.md moves accept/decline behind a
-- security-definer RPC that also validates the state transition and the expiry
-- window server-side, at which point even `status` can come out of this list.
revoke update on public.bookings from authenticated, anon;
grant update (status, responded_at, arrived_at, completed_at)
  on public.bookings to authenticated;

-- ---- S2: stripe_accounts ----------------------------------------------------
-- Connection state is asserted by Stripe, never by the venue. The V9 flow reads
-- this row; the Stripe webhook writes it via service_role.
drop policy if exists stripe_accounts_all on public.stripe_accounts;
drop policy if exists stripe_accounts_select on public.stripe_accounts;
create policy stripe_accounts_select on public.stripe_accounts
  for select using (public.owns_venue(venue_id));

revoke insert, update, delete on public.stripe_accounts from authenticated, anon;

-- ---- S3: venues -------------------------------------------------------------
-- The venue owns its profile and its pause switch. It does not own the terms of
-- its own deal (commission_rate, is_founding) or the trust state of its own
-- phone number (doorbell_verified, doorbell_verified_at). owner_user_id was
-- already protected by the policy's `with check`; keeping it out of the grant
-- makes that explicit rather than incidental.
revoke update on public.venues from authenticated, anon;
grant update (
  name, venue_type, venue_type_other, contact_name, doorbell_phone,
  address_raw, address_line1, city, region, postal_code, lat, lng,
  timezone, accepting_bookings, onboarding_completed_at
) on public.venues to authenticated;

comment on policy stripe_accounts_select on public.stripe_accounts is
  'Read-only for the venue owner. Connection state is written by the Stripe '
  'webhook via service_role -- a venue must never assert its own payout status.';
