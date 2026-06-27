-- ============================================================================
-- Aventure venue app — Row-Level Security
--
-- Model: a venue owner (auth.uid() = venues.owner_user_id) sees and manages only
-- their own venue's data. The matching engine, SMS worker, and payout worker run
-- with the service_role key, which bypasses RLS — so engine-owned writes
-- (bookings, offers, payouts, invites) need no authenticated INSERT policy.
-- ============================================================================

alter table public.venues                 enable row level security;
alter table public.venue_invites          enable row level security;
alter table public.offerings              enable row level security;
alter table public.offering_slots         enable row level security;
alter table public.availability_hours     enable row level security;
alter table public.availability_overrides enable row level security;
alter table public.bookings               enable row level security;
alter table public.booking_notes          enable row level security;
alter table public.booking_roster         enable row level security;
alter table public.booking_offers         enable row level security;
alter table public.stripe_accounts        enable row level security;
alter table public.payouts                enable row level security;
alter table public.payout_bookings        enable row level security;

-- ---- venues: owner reads, updates, and creates their own venue ----
create policy venues_select on public.venues
  for select using (owner_user_id = auth.uid());
create policy venues_insert on public.venues
  for insert with check (owner_user_id = auth.uid());
create policy venues_update on public.venues
  for update using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

-- venue_invites: pre-signup data, service role only (no authenticated policies).

-- ---- Owner-managed venue children (full CRUD on their own venue) ----
create policy offerings_all on public.offerings
  for all using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

create policy offering_slots_all on public.offering_slots
  for all
  using (public.owns_venue((select venue_id from public.offerings o where o.id = offering_id)))
  with check (public.owns_venue((select venue_id from public.offerings o where o.id = offering_id)));

create policy availability_hours_all on public.availability_hours
  for all using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

create policy availability_overrides_all on public.availability_overrides
  for all using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- ---- bookings: owner reads + updates (accept/decline/mark-arrived); ----
-- ---- inserts come from the engine via service role. ----
create policy bookings_select on public.bookings
  for select using (public.owns_venue(venue_id));
create policy bookings_update on public.bookings
  for update using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

create policy booking_notes_select on public.booking_notes
  for select using (public.owns_venue((select venue_id from public.bookings b where b.id = booking_id)));

create policy booking_roster_select on public.booking_roster
  for select using (public.owns_venue((select venue_id from public.bookings b where b.id = booking_id)));

-- booking_offers: a venue sees only its own offer; responds via update.
create policy booking_offers_select on public.booking_offers
  for select using (public.owns_venue(venue_id));
create policy booking_offers_update on public.booking_offers
  for update using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- ---- stripe_accounts: owner manages their own Connect record (V9 flow) ----
create policy stripe_accounts_all on public.stripe_accounts
  for all using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- ---- payouts: owner reads; writes come from the payout worker (service role) ----
create policy payouts_select on public.payouts
  for select using (public.owns_venue(venue_id));

create policy payout_bookings_select on public.payout_bookings
  for select using (public.owns_venue((select venue_id from public.payouts p where p.id = payout_id)));
