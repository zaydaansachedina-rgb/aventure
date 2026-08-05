-- ============================================================================
-- The default venue timezone is Toronto, because that is where we launch
-- ============================================================================
--
-- venues.timezone has defaulted to 'America/New_York' since the schema was
-- written on 2026-06-26. Aventure launches in the GTA. Every founding venue is
-- in America/Toronto.
--
-- This has never once shown up as a bug, and that is the whole problem. Toronto
-- and New York keep identical DST rules and identical offsets, to the minute,
-- every day of the year. A venue row stamped New York renders, computes its
-- response window, and checks its availability exactly as if it said Toronto.
-- Nothing is wrong on screen, so nothing gets fixed, and the wrong value keeps
-- being written.
--
-- It stops being harmless the moment a venue signs up outside Eastern. Then the
-- default is not a cosmetic mislabel, it is a booking placed on the wrong hour
-- of that venue's own calendar, and the failure looks like the app is broken
-- rather than like a column default nobody changed.
--
-- The onboarding RPC (20260731010000, re-declared by 20260804000000 and
-- 20260805000000) already coalesces a null p_timezone to 'America/Toronto', so
-- a venue created through the wizard has been correct for a while. The default
-- still governs every other write: service-role backfills, fixtures, the SQL
-- console, and anything future that inserts a venue without naming a zone. A
-- default that disagrees with the RPC next to it is a second answer to the same
-- question, and the two will disagree again the next time one of them moves.

alter table public.venues
  alter column timezone set default 'America/Toronto';

-- ---- Existing rows: deliberately not touched ---------------------------------
-- This migration changes the default only. It does NOT backfill
-- timezone = 'America/New_York' to Toronto, which was the first thing it tried.
--
-- The reasoning behind that backfill was that any New York row must have
-- inherited the old default, since the onboarding wizard has always written
-- Toronto. Checking the live project instead of assuming: every venue created
-- through onboarding is already America/Toronto, and the only two New York rows
-- are The Vault and Summit Boulders, the seed fixtures, which carry Greenpoint
-- and Court St addresses and New York lat/lng. They are correctly New York.
--
-- So the backfill had no wrong row to fix and one right row to break. There is
-- no column recording whether a zone was chosen or inherited, and without that
-- distinction a blanket UPDATE cannot tell "never set" from "set to Eastern on
-- purpose". The default is the actual defect; the data behind it is fine.
--
-- If a venue is ever found on the wrong zone, fix that row, not every row that
-- shares its value.

comment on column public.venues.timezone is
  'IANA tz. Defaults to America/Toronto: the founding cohort is in the GTA. '
  'Load-bearing, not decorative -- compute_response_window, '
  'booking_within_availability, venue_dashboard_kpis and the venue app''s '
  'clock rendering all convert through this zone.';
