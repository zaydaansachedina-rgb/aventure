# Auth build status (branch `kimi-build-auth`, 2026-07-23)

Scope of this pass: email OTP sign-in plus all shared plumbing, per
`kimi-build-auth-plan-20260722-215242.md`. Apple, Google, and phone are
deferred on provider config lead time, not on design.

## Completed and verified

| Plan item | What shipped | Proof |
| --- | --- | --- |
| 1. profiles-creation trigger | `supabase/migrations/20260723000000_auth_profiles_bootstrap.sql`: `create_profile_on_signup()` on `auth.users` (SECURITY DEFINER, pinned search_path, EXECUTE revoked from PUBLIC) | PGlite 12/12 (`bun run test:db`); live: all 3 test signups got a profiles row |
| 2. age gate | `profiles.date_of_birth` (nullable date) + `profiles_age_16_plus` check; DOB picker in `your-details.tsx` wired to a real profiles update; `Profile.dateOfBirth` in shared types | PGlite: under-16 rejected with 23514, exactly-16 accepted; live: same 23514 proof |
| 3. session persistence | `apps/mobile/src/lib/secureStorage.ts` hybrid adapter (AES ciphertext in AsyncStorage, key in SecureStore, web falls back to AsyncStorage); `persistSession: true` in `lib/supabase.ts` | typecheck; adapter review |
| 4. email sign-in | OTP flow: `auth-email.tsx` -> `auth-otp.tsx`; per-button pending guard on `auth.tsx` (ref-backed, spinner per button). Apple/Google buttons unchanged stubs | typecheck; live verifyOtp sessions in item 10 script |
| 5. error states | `src/lib/auth/errors.ts` branching on `error.code` (verified against installed auth-js ErrorCode union): otp_expired, not_confirmed, rate_limited, user_banned, network, pre_supabase, unknown | code review against auth-js source |
| 6. sign out | `user-profile.tsx` -> `useAuth().signOut()` with pending guard | auth-js source: signOut -> `_removeSession` -> storage.removeItem on the adapter |
| 8. session layer | `src/lib/auth/AuthProvider.tsx` in `_layout.tsx`: signed_out -> `/auth`; **`date_of_birth` NULL -> forced to `/your-details`** (hard requirement: NULL is onboarding incomplete); ready -> auth screens bounce to `/` | typecheck; routing review |
| 9. observability | `src/lib/auth/log.ts`: `logAuthFailure(provider, code)` only, never error objects | code review |
| 10. RLS re-verification | `apps/mobile/scripts/verify-auth-rls.mjs`: 3 real accounts via admin API, real verifyOtp sessions, A+B self-join seeded crew | **23/23 passed live**: crewmates see each other, outsider sees neither, accounts deleted via `auth.admin.deleteUser` |

Migration is deployed to the live project (`fekzpwzyheonjvzlhdoz`) via
`scripts/deploy-migration.mjs` (transactional). Working connection:
`aws-1-us-east-2.pooler.supabase.com:6543` (discovered via the DB IPv6 prefix
in AWS ip-ranges; `aws-0` pooler does not have this tenant).

## Not completed

- **Apple / Google / phone sign-in**: deferred on config lead time (Apple
  Developer account, Google OAuth clients, Twilio A2P). Structure is ready:
  `AuthProviderId` includes all four, per-button pending already keyed by
  provider, native SDK flows slot into `auth.tsx`'s `run()` plus a module in
  `src/lib/auth/`.
- **Item 10 force-kill cases** (kill app mid native-sheet / mid-OTP): skipped
  per scope; they need the native Apple/Google SDKs.
- **External config (plan's "External configuration" section, all of it)**:
  CAPTCHA on email/phone endpoints, custom SMTP + OTP email template, Apple /
  Google / Phone provider enablement in the dashboard. None of this is code.
- **Manual account linking UI**, Apple-relay-email non-linking (accepted v1
  limitation), moderation flow for age lies (ban/appeal), automated CI RLS
  regression suite: all explicitly out of the plan's scope.
- **`.env` hygiene**: the machine's `apps/mobile/.env` still has a mangled
  `SUPABASE_DB_URL` line (host part garbled). Correct value:
  `postgresql://postgres.fekzpwzyheonjvzlhdoz:[YOUR-PASSWORD]@aws-1-us-east-2.pooler.supabase.com:6543/postgres`
  with `SUPABASE_DB_PASSWORD` holding the raw password on its own line.
- **Pre-existing failures left alone**: `@aventure/crew` typecheck error
  (`CrewSkill` not exported; reproduced on the base tree), uncommitted
  `apps/venue/*` working-tree changes from another process (not part of this
  branch's commits).
- **Repo hygiene note**: `apps/mobile/AGENTS.md` points at Expo v56 docs but
  the app is on SDK 54.0.35; everything here was pinned to SDK 54.
