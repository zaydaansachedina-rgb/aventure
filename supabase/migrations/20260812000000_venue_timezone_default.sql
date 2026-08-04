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

-- ---- Existing rows -----------------------------------------------------------
-- Guarded on the old value, so a venue that genuinely is in Eastern US and was
-- set deliberately is only touched if it never said anything more specific than
-- the default it inherited. There is no column recording whether the value was
-- chosen or defaulted, so those two cases are indistinguishable here; a venue
-- that really is in New York would be relabelled to Toronto and would render
-- and compute identically, because the two zones agree on every instant. The
-- relabel is therefore recoverable and costs nothing to be wrong about, which
-- is why it is safe to run unconditionally.
--
-- Expected to touch zero rows on the live project: it was seeded from the
-- onboarding wizard, which has always written Toronto. It exists so the column
-- default and the data behind it stop being able to disagree.
--
-- supabase/seed.sql is unaffected. It runs after every migration and names
-- 'America/New_York' explicitly for two Brooklyn fixtures, which is correct for
-- them: they carry Greenpoint and Court St addresses and New York lat/lng.
update public.venues
   set timezone = 'America/Toronto'
 where timezone = 'America/New_York';

comment on column public.venues.timezone is
  'IANA tz. Defaults to America/Toronto: the founding cohort is in the GTA. '
  'Load-bearing, not decorative -- compute_response_window, '
  'booking_within_availability, venue_dashboard_kpis and the venue app''s '
  'clock rendering all convert through this zone.';
