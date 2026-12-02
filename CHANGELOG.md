# Changelog

Notable changes to aventure, newest first.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the version in `VERSION` follows [Semantic Versioning](https://semver.org/).

Versioning begins at 0.1.0. Work before this entry lives in git history only.

## [0.1.2.0] - 2026-12-02

A sweep down the backlog: things the app claimed to do and did not, a crash
screen where there was a white screen, and the docs a second developer needs.

- **Buttons that pretended now work or say they cannot.** The invite screen's
  copy buttons only flashed a check mark; they copy now (M30). The quest card's
  Save told people their card was in the camera roll when nothing was written;
  it now says saving is not available yet. The notifications prompt and the
  survey haptics stopped loading their packages lazily behind comments saying
  they were not installed (M62, M81).
- **Real users no longer see the developer Live/Idle toggle** on the home tab
  (M75).
- **A render crash shows a recovery screen** with a Try again button instead of
  a white screen (M7).
- **A bad Supabase env fails at boot with a clear message** that names the
  variable, and a secret key is refused outright so it cannot ship in a bundle
  (M86).
- **The crew service fee lives in one place**, `lib/pricing.ts`, instead of two
  literals that could disagree (M51).
- **Venue dashboard:** the week grid has an empty state instead of ~800px of
  blank table, and onboarding no longer accepts 123 as a nightly booking
  capacity.
- **Docs:** `CONTRIBUTING.md` (M94), a `docs/README.md` index (M95), and the
  README now says `api/` is a stub (M93). Stray binaries removed from
  `apps/mobile` (M89).

## [0.1.1.0] - 2026-08-06

The app can be built. Until now every build was Expo Go, which cannot load
`expo-secure-store`, `expo-notifications` or `expo-media-library` — three modules
the app already depends on. Nothing that touches the keychain or the camera roll
had ever run on hardware.

- **The app has a bundle identifier.** `world.aventure.app` on both platforms,
  reverse-DNS of a domain tied to the registered entity. This is a one-way door:
  changing it after the first store submission means a new listing and a download
  history that starts at zero. The Expo `slug` and `name` were still the
  scaffold's `aventure-app`, and `name` is the label under the icon on the home
  screen — that one would have shipped as a visible bug.

- **EAS Build is configured**, with development, preview and production profiles.
  Development and preview build APKs rather than app bundles, because an `.aab`
  cannot be sideloaded and the whole point of internal distribution here is that a
  Windows-only developer installs from a URL. `expo-notifications` and
  `expo-media-library` were dependencies but not registered plugins, so their
  permission strings never reached the native project at all. `npx expo-doctor`
  passes 18/18.

- **The EAS project belongs to an organization, not a person.** `eas init`
  attaches to whichever account is logged in, and this login holds two owner
  accounts with near-identical names, so it could have picked the wrong one
  silently. `owner` is now committed. A project under a personal account is the
  exact failure this work exists to prevent: the second developer's only route to
  a running app is an EAS install URL, and they cannot download one from an
  account they are not on.

- **The app no longer asks for your music library.**
  `android.permission.READ_MEDIA_AUDIO` grants read access to every audio file on
  the device. `expo-media-library` requests it for every caller regardless of use,
  and this app has no audio feature — it arrived as a plugin default, not a
  decision. Removing it from `android.permissions` would not have held, because
  Expo unions plugin-requested permissions into that array and the next prebuild
  puts it back without warning. It is in `blockedPermissions` instead, which
  strips it from the merged manifest even when a dependency declares it.
  `READ_MEDIA_VIDEO` stays. The media features on the roadmap are photo-shaped
  today (M67, M68), but video is a plausible extension of both and a permission
  is cheap to keep and awkward to add back after a release.

- **EAS builds can reach Supabase.** Caught in review, and it would have wasted
  the first build: `EXPO_PUBLIC_*` values are inlined into the bundle at build
  time, and EAS assembles its copy of the project by honouring `.gitignore` —
  which ignores `.env`. The one file the build needs was the one file that never
  arrived. Nothing warned, the build went green, and the app threw before the
  first frame with a message telling you to copy `.env.example` to `.env`, which
  is not advice you can follow on a phone. Each profile now names an
  `environment` and the values live on the EAS server.

- **`eas.json` pins a CLI floor** of 21.6.0, the version observed working, which
  is how two developers stay on one CLI now that it is deliberately not a project
  dependency. Adding `eas-cli` to `package.json` does fix `npx eas`, and was
  tried and reverted — `expo-doctor` rejects it outright. The real fix is
  invoking `npx eas-cli`, now written down along with why the obvious workaround
  is wrong.

## [0.1.0.2] - 2026-08-05

Onboarding repairs. A second developer starts soon, on Windows, with no Apple
account and no service role key, and this is what stood between a fresh clone and
a running app.

- **`bun run typecheck` passes.** It never had. `apps/crew` was a 46-line
  event-staffing scaffold importing a type that no longer exists, and it broke the
  one quality command the README told you to run. Deleted. The consumer app is
  `apps/mobile`, which the README now says in three places because `apps/crew` was
  listed first everywhere and had already sent work to the wrong directory twice.

- **The README gets you running.** It now names the consumer app at all, tells you
  to copy `.env.example` before starting the dev server rather than after hitting
  the error, points out that `bun run test:db` needs no credentials and works on a
  fresh clone, and says the doorbell is delivered by email. It had said SMS since
  delivery moved to Resend.

- **`apps/mobile` has a `typecheck` script.** Root `bun run typecheck` picks it up
  too, so one command now covers all four packages.

- **The Expo docs link points at the right major.** It said v56 for an app on
  SDK 54, which produces code that looks right and does not run.

- **`.env.example` names the session pooler.** It said "pooler string", and the
  Connect dialog offers two. The transaction pooler on 6543 connects fine for
  migrations and makes `pg_dump` impossible, so choosing it leaves you unable to
  back the project up without any sign that anything is wrong. It also now marks
  the admin credentials optional, because none of them are needed to run the app.

## [0.1.0.1] - 2026-08-05

Repairs only, no new features. Four defects that had one thing in common: each
was verified against a single consumer, recorded as correct, and left to be
discovered by the next thing that asked something different of it.

- **The migration ledger describes the database again.** It held 21 rows against
  36 migration files, and no recorded version matched a filename, so the CLI
  reported every file as pending while 35 were live. Anyone running `supabase
  migration up` would have watched the first non-idempotent file abort and
  nothing after it run. Reconciled with `supabase migration repair`: 35 applied,
  21 orphan rows cleared, one genuinely-unapplied migration left pending.

- **A migration can no longer apply without recording itself.**
  `scripts/deploy-migration.mjs` wrote the schema change and skipped the ledger,
  which is how the drift happened. It now writes the ledger row inside the same
  transaction as the DDL, refuses a version that is already recorded, and offers
  `--dry-run` to rehearse against the live schema and roll back.

- **The project can be backed up.** `config.toml` declared Postgres 15 against a
  17.6 server, so `supabase db dump` shipped a `pg_dump` that refused to read the
  database. Combined with the connection port below, there was no route to a
  restore point at all on a plan that has no automated backups.

- **`.env` connects in session mode.** The database URL used port 6543, the
  transaction pooler. That works for applying migrations, which is why it was
  recorded as correct, and cannot work for `pg_dump`. Now 5432.

- **The test suite stopped depending on what time you run it.** One matcher test
  built its quest time as "now plus 30 hours", which after mid-afternoon landed
  near midnight venue-local, where the session ran past closing and the
  availability guard rejected it. Green at 18:00 and red at 21:21 on identical
  code. Now pinned to a fixed venue-local hour, as its sibling suite already was.

## [0.1.0.0] - 2026-08-05

The release that connects the two halves of the marketplace. Until now the venue
side could be built, signed into and configured, but nothing had ever rung its
doorbell except a person clicking a test fixture.

- **The matcher, end to end.** `match_crew_request` ranks candidate venues and
  works down a ladder, `dispatch-pings` delivers each ping by email on a
  per-minute cron schedule, and accepting a ping links the booking back to its
  crew request so the ladder closes behind it. Hardened against two acceptances
  landing at once, and the dispatcher fails closed rather than open when it has
  no shared secret.

- **Email sign-in unified on codes.** One six-digit code, every time, instead of
  sometimes a code and sometimes a link. Sign-in now survives a reload and a new
  tab, holds its place on the code step while the owner goes to fetch the code,
  and speaks one error vocabulary instead of three.

- **Venues can run themselves.** A venue edits and removes its own offerings and
  prices, settings persist instead of silently discarding, and phone numbers
  that cannot receive a call are refused at entry. The app no longer assumes the
  venue operating it is us.

- **Timezones.** Every clock renders in the venue's own timezone rather than New
  York. The accompanying backfill was dropped after it turned out to have
  nothing correct to fix.

- **An experience can never be bookable for nothing.** An offering with no active
  price totalled zero, and because the matcher ranks cheapest first, that
  offering would have outranked every honestly priced venue in the region and
  taken bookings at no charge. Removing the last price on a live experience is
  now refused outright, and the matcher will not put a zero total on a ladder
  even if one reaches it some other way.

- **Security.** The doorbell's read window now expires instead of staying open
  forever. Offerings are scoped to their owner, so one venue can no longer see
  another's. The dispatcher fails closed without its secret, compares that secret
  in constant time, escapes venue-supplied text before it reaches an inbox, and
  keeps venue contact addresses out of its own response body. The hole `pg_net`
  leaves open is shut.

- **Design and honest copy.** Six design findings closed, settings header
  hierarchy reweighted, left nav scrolls instead of clipping its own footer.
  Screens no longer tell a venue the crew has already paid, or promise a sign-in
  link that is never sent.
