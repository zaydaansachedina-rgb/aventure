// PGlite validation for 20260723000000_auth_profiles_bootstrap.sql.
//
// Every trigger in this schema was validated in PGlite before being applied to
// the live project (see 20260722234000_advisor_hardening.sql); this is that
// harness for the auth bootstrap migration. A broken profiles-creation trigger
// does not fail gracefully in production: it surfaces to the client as a raw
// HTTP 500 at signup, the worst place in the auth flow for a silent failure.
// So this runs the full migration chain in an in-memory Postgres and proves:
//
//   1. inserting into auth.users creates the minimal profiles row
//   2. the trigger fires for a non-owner inserting role (GoTrue's position in
//      production), i.e. SECURITY DEFINER bypasses profiles' RLS
//   3. a client role still cannot insert a profiles row directly (the trigger
//      is the only path in, which is what makes DEFINER load-bearing)
//   4. the function is SECURITY DEFINER with a pinned search_path, and its
//      default PUBLIC EXECUTE grant is revoked
//   5. the profiles_age_16_plus check accepts 16+ and NULL, rejects under 16
//
// Note on the function's ON CONFLICT guard: it is deliberately NOT exercised
// here. profiles.id FKs to auth.users with ON DELETE CASCADE, so a
// pre-existing profile for a new auth.users insert is unreachable through the
// normal flow; the guard exists for admin replay/restore edge cases only.
//
// Run from the repo root: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const migrationsDir = fileURLToPath(new URL("../migrations/", import.meta.url));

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

async function expectError(fn, code, name) {
  try {
    await fn();
    check(name, false, "expected an error, none was thrown");
  } catch (e) {
    check(name, e?.code === code, `expected pg code ${code}, got ${e?.code}: ${e?.message}`);
  }
}

const db = new PGlite({ extensions: { pgcrypto } });

// --- Supabase environment stub ---------------------------------------------
// The migrations target a real Supabase project; PGlite is vanilla Postgres.
// Stub the pieces of the Supabase environment the migrations reference:
// the auth schema GoTrue owns, the anon/authenticated API roles, and
// auth.uid() (the stub returns a settable GUC so RLS policies compile).
await db.exec(`
  create schema auth;
  create table auth.users (
    id    uuid primary key default gen_random_uuid(),
    email text
  );
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create function auth.uid() returns uuid
    language sql stable
  as $$ select nullif(current_setting('app.test_uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant insert on auth.users to authenticated;
`);

// --- Apply every migration in order -----------------------------------------
// pglite:skip marks migrations that need server extensions this in-process
// Postgres does not ship (pg_cron, pg_net). They carry no schema or behaviour a
// test could assert; applying them just aborts the run on "extension not
// available", which is how the whole suite broke once already.
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .filter((f) => !readFileSync(join(migrationsDir, f), "utf8").startsWith("-- pglite:skip"))
  .sort();
for (const f of files) {
  const sql = readFileSync(join(migrationsDir, f), "utf8");
  await db.exec(sql);
}
console.log(`applied ${files.length} migrations`);

// --- 1. Trigger exists and fires --------------------------------------------
const { rows: trig } = await db.query(`
  select tgname from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'auth' and c.relname = 'users' and tgname = 'trg_auth_users_create_profile'
`);
check("trigger trg_auth_users_create_profile exists on auth.users", trig.length === 1);

const uid1 = "11111111-1111-1111-1111-111111111111";
await db.query(`insert into auth.users (id, email) values ($1, $2)`, [uid1, "one@test.invalid"]);
const { rows: p1 } = await db.query(`select id, first_name, date_of_birth from public.profiles where id = $1`, [uid1]);
check("auth.users insert creates minimal profiles row", p1.length === 1 && p1[0].first_name === null && p1[0].date_of_birth === null);

// --- 2. Trigger fires for a non-owner inserting role -------------------------
// In production the inserting role is GoTrue's, not the profiles table owner.
const uid3 = "33333333-3333-3333-3333-333333333333";
await db.exec(`set role authenticated`);
await db.query(`insert into auth.users (id, email) values ($1, $2)`, [uid3, "three@test.invalid"]);
await db.exec(`reset role`);
const { rows: p3 } = await db.query(`select id from public.profiles where id = $1`, [uid3]);
check("trigger bypasses profiles RLS as definer (non-owner insert)", p3.length === 1);

// --- 3. Client roles cannot insert profiles directly -------------------------
// The trigger is the only path in; this is why DEFINER is load-bearing.
await db.exec(`set role authenticated; set app.test_uid = '44444444-4444-4444-4444-444444444444'`);
await expectError(
  () => db.query(`insert into public.profiles (id) values ('44444444-4444-4444-4444-444444444444')`),
  "42501",
  "authenticated role blocked from direct profiles insert by RLS",
);
await db.exec(`reset role`);

// --- 4. Function hardening attributes ----------------------------------------
const { rows: fn } = await db.query(`
  select p.prosecdef, p.proconfig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'create_profile_on_signup'
`);
check("function is security definer", fn.length === 1 && fn[0].prosecdef === true);
check(
  "function pins search_path = public",
  fn.length === 1 && (fn[0].proconfig ?? []).includes("search_path=public"),
  JSON.stringify(fn[0]?.proconfig),
);
// A NULL proacl means default privileges (PUBLIC has EXECUTE); after the
// REVOKE it is an empty array. Assert both that the default is gone and that
// no aclitem grants EXECUTE (X) to an empty grantee (PUBLIC).
const { rows: priv } = await db.query(`
  select p.proacl is not null as acl_hardened,
         exists (
           select 1 from unnest(coalesce(p.proacl, '{}'::aclitem[])) g
           where split_part(g::text, '=', 1) = '' and g::text like '%X%'
         ) as public_can_exec
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'create_profile_on_signup'
`);
check(
  "EXECUTE revoked from PUBLIC (not RPC-reachable)",
  priv.length === 1 && priv[0].acl_hardened === true && priv[0].public_can_exec === false,
  JSON.stringify(priv[0]),
);

// --- 5. Age gate --------------------------------------------------------------
await db.query(`update public.profiles set date_of_birth = (current_date - interval '20 years')::date where id = $1`, [uid1]);
check("20-year-old birthdate accepted", true);
await db.query(`update public.profiles set date_of_birth = (current_date - interval '16 years')::date where id = $1`, [uid1]);
check("exactly-16-today birthdate accepted (16 is the minimum, inclusive)", true);
await db.query(`update public.profiles set date_of_birth = null where id = $1`, [uid1]);
check("NULL date_of_birth accepted (pre-details-screen state)", true);
await expectError(
  () => db.query(`update public.profiles set date_of_birth = (current_date - interval '16 years')::date + 1 where id = $1`, [uid1]),
  "23514",
  "under-16 birthdate rejected with check violation 23514",
);
await expectError(
  () => db.query(`update public.profiles set date_of_birth = (current_date - interval '10 years')::date where id = $1`, [uid1]),
  "23514",
  "10-year-old birthdate rejected with check violation 23514",
);

console.log(`\n${passed} passed, ${failed} failed`);
await db.close();
process.exit(failed === 0 ? 0 : 1);
