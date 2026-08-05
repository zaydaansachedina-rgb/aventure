# Expo HAS CHANGED

This app is on **SDK 54** (`expo ^54.0.35` in package.json). Read the exact
versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

Check `package.json` rather than trusting this line: it said v56 for a month
while the app ran 54, which is worse than saying nothing. Versioned Expo docs
differ enough between majors that following the wrong set produces code that
looks right and does not run.

# NEVER run `supabase db reset` against the live project

It drops every table and replays the migrations from scratch. Against production
that is total data loss: every venue, booking, payout and account.

The migration ledger does not match the files. The CLI will report **36
migrations pending. They are not pending.** 35 of the 36 are applied and live;
`supabase_migrations.schema_migrations` holds 21 rows whose `version` values
match no filename, because `scripts/deploy-migration.mjs` never wrote ledger
rows. The schema is correct and the bookkeeping is wrong, not the other way
round.

The trap: you see "36 pending", conclude the database is behind, and reach for
`db reset` to force it into line. That command believes the ledger and destroys
the database that is actually right.

Treat `supabase migration up` and `supabase db push` against production as
blocked for the same reason until M92 is closed. Apply single files with
`scripts/deploy-migration.mjs`. Tracked as M92 in `apps/mobile/TODOS.md`.

# Migration filenames: check the last one, do not trust the date

Migrations in `supabase/migrations/` apply in filename order, so the only rule
that actually matters is that a new file sorts **after** every migration already
applied. The `YYYYMMDDHHMMSS` prefix is meant to be the authoring date, and
following that convention blindly will currently produce a broken migration.

Existing filenames run ahead of real time. They reach `20260815000000` while the
real date is well before that, so a migration stamped with today's true date
sorts *before* work that is already live in the project. It would then either
never run, or run against a schema that has moved past it.

Before adding one, run `ls supabase/migrations/ | tail -1` and pick a prefix
greater than what you see. Use the real date only once the calendar has passed
the highest existing prefix. `20260816000000_offering_must_keep_a_price.sql` was
named this way on purpose, not by copying the pattern.

Applied migrations are immutable. To change a function that has shipped, add a
new migration with `create or replace`, the way
`20260811000000_matcher_hardening.sql` replaces `20260808000000_matcher.sql`.
Editing the original leaves the live database on the old definition with no
record that anything diverged.
