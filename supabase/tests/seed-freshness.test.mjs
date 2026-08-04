// The seed has to still be telling its story tomorrow.
//
// It previously hardcoded absolute timestamps (starts_at = 2026-07-10). By the
// time anyone ran the venue app against it, every one of those moments was in
// the past, so a correctly-seeded database rendered as a product with no
// customers: zero KPIs, an empty week grid, no doorbell to answer, and an
// earnings screen with nothing on it. The mock data layer deliberately used
// relative offsets to avoid exactly this; the seed did not.
//
// A seed that rots silently is worse than no seed, because it looks like a bug
// in the app. This test fails the day the seed stops being live.
//
// Run from the repo root: bun run test:db
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const migrationsDir = fileURLToPath(new URL("../migrations/", import.meta.url));
const seedPath = fileURLToPath(new URL("../seed.sql", import.meta.url));

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failed++;
    console.error(`  FAIL ${name}${detail ? ` -- ${detail}` : ""}`);
  }
}

const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('app.test_uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
`);

// pglite:skip marks migrations that need server extensions this in-process
// Postgres does not ship (pg_cron, pg_net). They carry no schema or behaviour a
// test could assert; applying them just aborts the run on "extension not
// available", which is how the whole suite broke once already.
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .filter((f) => !readFileSync(join(migrationsDir, f), "utf8").startsWith("-- pglite:skip"))
  .sort();
for (const f of files) await db.exec(readFileSync(join(migrationsDir, f), "utf8"));

// Applying at all is the first assertion: pg_temp helpers, enum casts and the
// availability guard all have to hold.
let applied = true;
try {
  await db.exec(readFileSync(seedPath, "utf8"));
} catch (e) {
  applied = false;
  check("seed applies cleanly", false, `${e?.code}: ${e?.message}`);
}
if (applied) check("seed applies cleanly", true);

const q = async (sql) => (await db.query(sql)).rows;

// --- The live doorbell ---------------------------------------------------------
const pending = await q(`
  select id, starts_at > now() as future,
         request_expires_at > now() as window_open,
         notify_after is not null   as notify_set,
         confirmation_reference     as ref
    from public.bookings where status = 'pending'`);
check("there is a live pending request", pending.length === 1);
check("its quest is still in the future", pending[0]?.future === true);
check(
  "its response window is still open (the trigger computed it from now)",
  pending[0]?.window_open === true,
);
check("notify_after was computed", pending[0]?.notify_set === true);
// A reference is minted on accept by respond_to_booking. Seeding one onto a
// pending row taught the accept path to overwrite a live unique value.
check("a pending booking carries no confirmation reference", pending[0]?.ref === null);

// --- The completed booking + payout story --------------------------------------
const done = await q(`
  select starts_at < now() as past, completed_at is not null as wrapped
    from public.bookings where status = 'completed'`);
check("there is a completed booking", done.length === 1);
check("it is in the past", done[0]?.past === true);
check("it is marked complete", done[0]?.wrapped === true);

const payouts = await q(`select status, paid_at is not null as paid from public.payouts`);
check("its payout exists and is paid", payouts.length === 1 && payouts[0].paid === true);

// --- Availability ---------------------------------------------------------------
const override = await q(`select date > current_date as upcoming from public.availability_overrides`);
check("the seeded closure is still upcoming", override.every((r) => r.upcoming === true));

// --- No absolute timestamps snuck back into the time-bearing tables ------------
// created_at / onboarding dates are deliberately historical and excluded: they
// are backstory, not the live story.
const stale = await q(`
  select count(*)::int as n from public.bookings
   where starts_at < now() - interval '30 days'`);
check("no booking is anchored to a long-past absolute date", stale[0].n === 0, JSON.stringify(stale[0]));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
