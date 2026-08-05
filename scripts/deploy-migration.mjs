// Applies ONE migration file to the live Supabase project, in a transaction,
// and records it in the migration ledger as part of that same transaction.
//
// The supabase CLI is not part of this repo's toolchain, so migrations have
// historically been applied by hand; this keeps the same one-shot semantics
// (apply exactly this file, all-or-nothing) without the dashboard round trip.
//
// ---- Why the ledger write is not optional -----------------------------------
// The first version of this script applied the DDL and wrote nothing to
// supabase_migrations.schema_migrations. That is how the project ended up with
// 21 ledger rows against 36 migration files, none of the recorded versions
// matching a filename, and 35 files applied but unrecorded (M92). The schema was
// correct the whole time; only the bookkeeping was wrong. But a wrong ledger is
// not harmless: `supabase migration up` reports every file as pending, the first
// non-idempotent one aborts, and nothing after it ever runs. Worse, someone
// reading that pending list can conclude the database is behind and reach for
// `supabase db reset`, which believes the ledger and drops the database that was
// right.
//
// So the row and the DDL commit together or not at all. A migration that applied
// but did not record itself is the exact defect this script created once.
//
// Env (from apps/mobile/.env, gitignored; read from process.env, never printed):
//   SUPABASE_DB_URL       the connection string from dashboard > Connect, with
//                         the [YOUR-PASSWORD] placeholder left in place OR
//                         already containing a URL-safe password
//   SUPABASE_DB_PASSWORD  the raw database password (optional). When set, it is
//                         percent-encoded and substituted for the placeholder,
//                         so passwords containing / @ : # etc. work without
//                         hand-encoding.
//
// Usage (from the repo root):
//   node --env-file=apps/mobile/.env scripts/deploy-migration.mjs supabase/migrations/<file>.sql
//   node --env-file=apps/mobile/.env scripts/deploy-migration.mjs --dry-run supabase/migrations/<file>.sql
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import pg from "pg";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const file = args.find((a) => !a.startsWith("--"));
const template = process.env.SUPABASE_DB_URL;
const rawPassword = process.env.SUPABASE_DB_PASSWORD;

if (!file || !template) {
  console.error("usage: node --env-file=apps/mobile/.env scripts/deploy-migration.mjs [--dry-run] <migration-file>");
  console.error(file ? "SUPABASE_DB_URL is not set in the env file" : "no migration file given");
  process.exit(1);
}

// ---- Filename is the source of the ledger key -------------------------------
// The CLI matches on `version`, which is the timestamp prefix, not on `name`.
// Deriving both from the filename is what keeps `supabase migration list` honest
// afterwards. Anything that cannot be parsed is refused rather than guessed at,
// because a row with a made-up version is worse than no row: it looks applied.
const base = basename(file);
const parsed = /^(\d{14})_(.+)\.sql$/.exec(base);
if (!parsed) {
  console.error(`refusing ${base}: filename must be <14-digit-timestamp>_<name>.sql`);
  console.error("the timestamp prefix becomes supabase_migrations.schema_migrations.version");
  process.exit(1);
}
const [, version, name] = parsed;

let connectionString = template;
if (rawPassword) {
  const encoded = encodeURIComponent(rawPassword);
  if (template.includes("[YOUR-PASSWORD]")) {
    connectionString = template.replace("[YOUR-PASSWORD]", encoded);
  } else {
    const at = template.lastIndexOf("@");
    const schemeEnd = template.indexOf("://") + 3;
    const userinfo = template.slice(schemeEnd, at);
    const user = userinfo.split(":")[0];
    const host = template.slice(at);
    connectionString = `${template.slice(0, schemeEnd)}${user}:${encoded}${host}`;
  }
}

const sql = readFileSync(file, "utf8");
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query("begin");

  // ---- Refuse a version that is already recorded ----------------------------
  // Checked inside the transaction for a readable error. The primary key on
  // `version` is what actually makes it race-safe: two concurrent runs of the
  // same file cannot both insert, so the second fails on the constraint even if
  // both passed this SELECT.
  const { rows: already } = await client.query(
    "select name from supabase_migrations.schema_migrations where version = $1",
    [version],
  );
  if (already.length > 0) {
    // if/else rather than an early process.exit(). exit() terminates before the
    // `finally` runs, so the pooler connection is dropped instead of closed, and
    // on Windows it can truncate a piped stdout mid-write. The four lines below
    // are the entire explanation for a non-zero exit; losing them leaves the
    // caller with a bare failure and nothing to act on.
    await client.query("rollback");
    console.error(`refusing ${base}: version ${version} is already recorded as "${already[0].name}"`);
    console.error("nothing was applied. to change a migration that has shipped, add a new one");
    console.error("with `create or replace`; to correct the ledger itself, use");
    console.error("`supabase migration repair`, not this script");
    process.exitCode = 1;
  } else {
    await client.query(sql);

    await client.query(
      `insert into supabase_migrations.schema_migrations (version, name, statements)
       values ($1, $2, $3)`,
      [version, name, [sql]],
    );

    if (dryRun) {
      // A real rehearsal, not a static check: the DDL ran, the ledger insert ran,
      // and both are discarded. That proves the migration actually applies against
      // the live schema rather than only that the file parses.
      //
      // It takes the same locks the real run would, briefly. On a database with a
      // per-minute cron dispatcher, do not rehearse a migration that rewrites a
      // large table during a busy period.
      await client.query("rollback");
      console.log(`DRY RUN ok: ${base} applies cleanly and would record version ${version}`);
      console.log("rolled back, nothing was kept");
    } else {
      await client.query("commit");
      console.log(`applied ${base} and recorded version ${version}`);
    }
  }
} catch (e) {
  try {
    await client.query("rollback");
  } catch {}
  console.error(`failed to apply ${base}; transaction rolled back, ledger unchanged`);
  console.error(e?.message ?? e);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
