# Deploying the venue web app

How `apps/venue` gets to production, what to set, how to undo it, and what to check
afterwards. Config lives in [`apps/venue/vercel.json`](../apps/venue/vercel.json).

## Host

Vercel. The venue app is a static Vite SPA with no server of its own, and the one
thing a host must get right here is the SPA fallback: `/requests/:id?t=<token>`
arrives as a cold deep link from an SMS on a phone that has never loaded the site,
so every unmatched path has to return `index.html`. Vercel does that with a single
rewrite, gives per branch preview URLs for free, and rolls back by promoting an
older build rather than rebuilding, which matters when a bad deploy means venues
cannot answer bookings.

Nothing in `vercel.json` is Vercel specific except the file format. If the host ever
changes, the two things to carry over are the catch all rewrite and the response
headers.

## Project settings (once)

Create the Vercel project from the repo, then set:

| Setting | Value |
| ------- | ----- |
| Root Directory | `apps/venue` |
| Include files outside the root directory | on (the app imports `@aventure/shared`) |
| Framework Preset | Vite |
| Build Command | `bun run build` (already in `vercel.json`) |
| Output Directory | `dist` (already in `vercel.json`) |
| Install Command | leave on auto |

`vercel.json` is read from the Root Directory, so `apps/venue` must be set or the
rewrite and the headers are silently ignored and the doorbell 404s.

Install is left on auto because `bun.lock` sits at the repo root and Vercel installs
the whole workspace from there. If a build ever fails with an unresolved
`@aventure/shared`, override Install Command with `cd ../.. && bun install`.

`@aventure/shared` ships TypeScript source (its `main` points at `src/index.ts`), so
there is no package to build first. `bun run build` in `apps/venue` is the whole build.

## Environment variables

Set both in Vercel under Settings, Environment Variables, for **Production, Preview,
and Development**. Values come from the Supabase project, same as
`apps/venue/.env.example`.

| Variable | Where to find it |
| -------- | ---------------- |
| `VITE_SUPABASE_URL` | Supabase dashboard, Project Settings, Data API |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase dashboard, Project Settings, API Keys |

Three things about these:

1. **Vite inlines them at build time.** They are baked into the JS bundle. Editing
   them in the dashboard changes nothing until you redeploy, and the redeploy must
   rebuild rather than reuse the build cache.
2. **They are public by design.** The publishable key is meant to ship in a browser
   bundle; row level security is the real boundary. The service role key must never
   be set on this project, only on server side workers.
3. **A missing or misnamed variable renders a blank white page, not an error.**
   `src/lib/supabase.ts` throws at module load, before React mounts, so there is no
   error UI and nothing obviously wrong on screen. If a deploy comes back blank,
   check the variable names first. `VITE_SUPABASE_ANON_KEY` is the old name and does
   not work.

## First deploy

1. Push the branch and open a PR. Vercel builds a preview URL.
2. Run the verify checklist below against the preview URL, including the doorbell
   step, using a real pending booking from the dev project.
3. Merge. The production deploy runs from the default branch.
4. Attach the production domain in Settings, Domains.
5. Point everything that links into this app at the production domain:
   - the SMS doorbell link base used by the sender worker, so texts carry
     `https://<domain>/requests/<id>?t=<token>`
   - Supabase Auth, Site URL and the Redirect URLs allowlist, so email links land
     back on the deployed origin
6. Re-run the verify checklist against production.

## Rollback

Vercel keeps every previous production build.

- Dashboard: Deployments, open the last known good production deployment, Instant
  Rollback (or Promote to Production). No rebuild, so it takes seconds and cannot
  fail on a broken build.
- CLI: `vercel rollback <deployment-url>`.

Then revert the offending commit in git so the next deploy does not reintroduce it.

Rollback only moves the frontend. It does not undo Supabase migrations, and a
frontend rolled back past a migration may be talking to a schema it does not expect.
If the bad deploy included a migration, decide about the database separately.

## Verify after deploy

Run these against the deployed URL, not localhost. Steps 1 and 2 are the gate: they
are the core loop, and step 1 fails silently and completely if the rewrite is not in
effect.

1. **Cold doorbell deep link.** Take a real pending booking id and its token, open
   `https://<domain>/requests/<id>?t=<token>` in a fresh private window with no
   session, ideally on a phone. It must render the request screen. A 404 or the
   Vercel not found page means the rewrite is not being applied, which usually means
   the project's Root Directory is not `apps/venue`. This is the failure that breaks
   the product without breaking anything a logged in owner would ever see.
2. **Answer it.** Accept or decline from that same no session tab and confirm the
   result screen. This proves the RPC call reached Supabase through the CSP.
3. **Reload every authed route directly** (not by clicking through the app):
   `/calendar`, `/earnings`, `/settings`, `/bookings/<id>`. Each must load the app,
   then redirect to login if there is no session. A 404 on any of them is the same
   rewrite problem as step 1.
4. **Console is clean.** Open DevTools on the doorbell screen and on the dashboard.
   Any line starting with "Refused to" is a CSP violation, and something is broken
   or about to be. Compare against the CSP notes below before relaxing anything.
5. **Fonts render.** Headlines in Fraunces, body in Satoshi. If both fall back to a
   system font, `style-src` or `font-src` is wrong.
6. **Not blank.** A white page with an empty `<div id="root">` means the Supabase
   env vars are missing or misnamed on that environment.
7. **Headers are live.** `curl -sI https://<domain>/` and confirm
   `content-security-policy`, `x-content-type-options`, `referrer-policy`.
8. **Log in end to end** on the deployed origin, since the OTP email path depends on
   the Supabase Site URL set above.

## About the CSP

The venue app keeps a Supabase refresh token in `localStorage`, so cross site
scripting is the live threat: any script that runs on this origin can take a session.
The CSP in `apps/venue/vercel.json` is written against that, and the strongest lever
is `script-src 'self'` with no `unsafe-inline` and no `unsafe-eval`, which the Vite
build allows because it emits one external module script and zero inline script tags.

Verified locally against the production bundle served with these exact headers: the
doorbell route rendered, both fonts loaded, and the `get_booking_by_token` RPC was
issued with no console violations.

### Gaps this CSP does not close

`vercel.json` has to be strict JSON and Vercel rejects unknown keys, so these notes
cannot live as comments next to the policy. They live here. Read them before editing
the header.

1. **`connect-src` allows `https://*.supabase.co` and `wss://*.supabase.co`, not just
   our project.** An attacker who does get script execution could exfiltrate to a
   Supabase project they own. The wildcard is deliberate: the exact project host is a
   project ref, and project refs do not belong in a committed config file. Closing it
   properly means generating the header at build time from `VITE_SUPABASE_URL`, which
   needs a build script this change was not scoped to touch. Worth doing.
2. **`style-src` includes `'unsafe-inline'`.** The app sets inline `style`
   attributes in about a dozen places (`WeekGrid` computes its grid columns that
   way), and CSP cannot distinguish those from injected ones. Dropping `'unsafe-inline'`
   requires removing every inline style first. CSS injection is a much weaker vector
   than script injection, so this is the acceptable half of the tradeoff.
3. **Fonts come from Google and Fontshare.** `fonts.googleapis.com` and
   `api.fontshare.com` are trusted to serve CSS, and `fonts.gstatic.com` and
   `cdn.fontshare.com` to serve font files. Self hosting the two families would let
   all four hosts come out of the policy and would also drop two third party round
   trips from first paint.
4. **CSP does not protect against a compromised dependency.** `script-src 'self'`
   only constrains where scripts load from. Anything that ships inside our own bundle
   runs with full access to the token. Keep the app free of
   `dangerouslySetInnerHTML`, as `src/lib/supabase.ts` already warns.

### When you change these things, change the CSP

- **Adding Stripe:** needs `https://js.stripe.com` in `script-src` and `frame-src`,
  `https://api.stripe.com` in `connect-src`, and the `payment=()` entry removed from
  `Permissions-Policy`. It will fail silently otherwise.
- **Turning on Vercel Analytics or Speed Insights:** needs
  `https://va.vercel-scripts.com` in `script-src` and `connect-src`.
- **Serving images from Supabase Storage:** already allowed by `img-src`.
- **Adding a service worker or web worker:** needs `worker-src`.

`Strict-Transport-Security` is sent with `includeSubDomains`. If any subdomain of the
production apex is ever served over plain HTTP, drop that token before shipping the
domain.

## Follow ups not done here

- `.vercel/` is not in `.gitignore`. Add it before anyone runs `vercel link` locally.
- Generate `connect-src` from `VITE_SUPABASE_URL` at build time to kill the wildcard
  (gap 1).
- The consumer app (`apps/mobile`) has no deploy path yet. It is Expo / React Native
  and ships through EAS Build and the App Store, not Vercel, so it needs `eas.json`
  (tracked as M2) rather than a second entry here. `apps/crew` used to be listed in
  this slot; it was a wrong-domain scaffold and was deleted on 2026-08-05.
