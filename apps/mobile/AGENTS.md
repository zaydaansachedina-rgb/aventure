# Expo HAS CHANGED

This app is on **SDK 54** (`expo ~54.0.36` in package.json). Read the exact
versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

Check `package.json` rather than trusting this line: it said v56 for a month
while the app ran 54, which is worse than saying nothing. Versioned Expo docs
differ enough between majors that following the wrong set produces code that
looks right and does not run.

# Building this app

## Run the CLI as `eas-cli`, not `eas`

```
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile development
```

**`npx eas <anything>` fails** with `could not determine executable to run`. The
package is `eas-cli` and the binary inside it is `eas`, so npx searches for a
package called `eas` and finds nothing. The error names neither package, which
makes it look like a broken install rather than a wrong command.

Do NOT fix this by adding `eas-cli` to `package.json`. It resolves `npx eas`, and
`expo-doctor` then fails with "EAS CLI should not be installed in your project."
Expo wants it global or via npx. That was tried on 2026-08-05 and reverted.

Version drift between two developers is handled instead by `cli.version` in
`eas.json`, which is the mechanism Expo intends for exactly this.

`npx eas-cli@latest` re-downloads if npm's cache is cold, which took over seven
minutes on one Windows machine. It is not hung. `npm install -g eas-cli` avoids
the wait.

**`eas build --platform ios` before the Apple Developer account clears drops you
into an unexplained credentials prompt.** It does not say "you need a paid Apple
Developer account." It asks for credentials it cannot obtain and waits. If you
hit that prompt, the account is the reason; stop and check its status rather than
trying to answer it.

That gate is Apple's and there is no way around it: installing on a physical
iPhone needs a provisioning profile, which needs the paid Developer Program.

What works before the account exists:

| Path | Needs Apple account? | Who |
|---|---|---|
| `npx expo start --web` | no | anyone, any OS |
| `npx expo run:ios` (Simulator) | **no** — Simulator builds use free provisioning | Mac only |
| `eas build -p android --profile development` | no | anyone, installs on a real Android phone |
| `eas build -p ios` | **yes** | blocked until approved |

The Simulator path is the daily driver on a Mac. It needs no EAS account and no
Developer account, and it exercises the real `expo-secure-store` path that the web
build fakes.

## Why `eas.json` looks the way it does

`eas.json` is strict JSON and takes no comments, so the reasoning lives here.

- **`cli.appVersionSource: "remote"`** — EAS owns `buildNumber` and `versionCode`.
  Without this key newer EAS CLI versions warn or refuse.
- **`android.buildType: "apk"` on `development` and `preview`** — the default for
  a non-development profile is `app-bundle`, and an `.aab` **cannot be sideloaded
  onto a phone**. The whole point of internal distribution here is that a
  Windows-only developer can install a build from a URL, so the APK is
  load-bearing, not a preference. `production` keeps `app-bundle` because that is
  what Google Play wants.
- **`distribution: "internal"`** — this is what produces an installable
  over-the-air URL instead of a store submission.
- **`developmentClient: true` on `development`** — pairs with the
  `expo-dev-client` dependency. Without both, the build cannot attach to a Metro
  bundler and the dev menu never appears.
- **`environment` on all three profiles** — see the next section. EAS infers a
  default that happens to match these three, but the inference is not documented
  as stable and the failure it produces is silent.

## Your `.env` does not travel to EAS. Set the variables on the server.

`src/lib/supabase.ts:26` throws at module scope if `EXPO_PUBLIC_SUPABASE_URL` or
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is missing. That module is reached from the
root layout, so a build without them installs fine and then dies before the first
frame, showing a message that tells you to copy `.env.example` to `.env` — advice
you cannot act on, because you are holding a phone.

The reason it happens: `EXPO_PUBLIC_*` variables are **inlined into the bundle at
build time**, not read on the device. On your machine they come from
`apps/mobile/.env`. EAS Build gets its copy of the project by honouring
`.gitignore`, and the root `.gitignore` ignores `.env`, so the one file the build
needs is the one file that never arrives. Nothing warns you. The build goes green.

Set them once per environment instead:

```
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL \
  --value https://<ref>.supabase.co --environment development --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
  --value <publishable-key> --environment development --visibility plaintext
```

Repeat for `--environment preview` and `--environment production`. Variables do
not carry across environments; a value set only on `development` leaves a preview
build in exactly the same crash. Verify with
`npx eas-cli@latest env:list --environment development`.

`plaintext` is the right visibility here and not a shortcut. These two values are
inlined into the JavaScript bundle by design, so anyone holding the APK can read
them either way — `.env.example` says so directly. RLS is the security boundary,
not key secrecy. Anything WITHOUT the `EXPO_PUBLIC_` prefix (the service role key,
the database URL) is a real secret, must never be given that prefix, and has no
business in a client build at all.

## `blockedPermissions` is doing real work — do not delete it

`app.json` blocks `android.permission.READ_MEDIA_AUDIO`. That permission grants
read access to every audio file on the device, and nothing in this app plays,
records or reads audio. `expo-media-library` requests it for all callers
regardless of what they use, so it arrived as a plugin default, not a decision.

Deleting it from `android.permissions` is not enough and will not hold.
`withPermissions` **unions** whatever a config plugin asks for into that array
(`@expo/config-plugins/build/android/Permissions.js`), so the array is a floor,
not a ceiling: the next `expo prebuild` after a plugin update puts the permission
straight back, and nothing warns you. `blockedPermissions` is the only field that
enforces removal — it emits `tools:node="remove"` into the merged manifest, which
strips the permission even when a dependency declares it.

The cost of getting this wrong is not a build failure. It is a Play Store
listing that tells a nineteen-year-old the app wants their music library, at the
install prompt, before they have seen a single screen.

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
