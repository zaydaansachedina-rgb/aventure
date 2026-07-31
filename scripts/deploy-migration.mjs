// Applies ONE migration file to the live Supabase project, in a transaction.
// The supabase CLI is not part of this repo's toolchain, so migrations have
// historically been applied by hand; this keeps the same one-shot semantics
// (apply exactly this file, all-or-nothing) without the dashboard round trip.
//
// Env (from apps/mobile/.env, gitignored; read from process.env, never
// printed):
//   SUPABASE_DB_URL       the pooler connection string from dashboard >
//                         Connect, with the [YOUR-PASSWORD] placeholder left
//                         in place OR already containing a URL-safe password
//   SUPABASE_DB_PASSWORD  the raw database password (optional). When set, it
//                         is percent-encoded and substituted for the
//                         placeholder, so passwords containing / @ : # etc.
//                         work without hand-encoding.
//
// Usage (from the repo root):
//   node --env-file=apps/mobile/.env scripts/deploy-migration.mjs supabase/migrations/<file>.sql
import { readFileSync } from "node:fs";
import pg from "pg";

const file = process.argv[2];
const template = process.env.SUPABASE_DB_URL;
const rawPassword = process.env.SUPABASE_DB_PASSWORD;

if (!file || !template) {
  console.error("usage: node --env-file=apps/mobile/.env scripts/deploy-migration.mjs <migration-file>");
  console.error(file ? "SUPABASE_DB_URL is not set in the env file" : "no migration file given");
  process.exit(1);
}

// Substitute the raw password when given separately. Two accepted shapes:
// the dashboard string with the [YOUR-PASSWORD] placeholder left in, or a
// string whose inline password segment is wrong/unencoded (it gets replaced
// wholesale). The placeholder brackets are themselves invalid in a URL,
// which is exactly why the dashboard asks users to replace them.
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
  await client.query(sql);
  await client.query("commit");
  console.log(`applied ${file}`);
} catch (e) {
  try {
    await client.query("rollback");
  } catch {}
  console.error(`failed to apply ${file}; transaction rolled back`);
  console.error(e?.message ?? e);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
