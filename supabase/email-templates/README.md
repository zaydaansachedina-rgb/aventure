# Auth email templates

Canonical source for the five Supabase auth emails. The dashboard is the thing
that actually sends, but it is a textarea with no history, so these files are
the reviewable copy. If you change one in the dashboard, change it here too.

## The rule

**Every template carries `{{ .Token }}` and no link.** One verification path,
no exceptions.

This was decided after email auth went inconsistent: some addresses got a link
with an encoded token, others got a code. The cause is that Supabase picks the
template by *account state*, not by which function you called. `signInWithOtp`
with `shouldCreateUser: true` sends **Confirm signup** to an address that does
not exist yet and **Magic Link** to one that does. When only Magic Link had been
moved to `{{ .Token }}`, first-time users got the default link and returning
users got a code, from the same button.

## Why code and not link

| | `{{ .ConfirmationURL }}` | `{{ .TokenHash }}` | `{{ .Token }}` |
| --- | --- | --- | --- |
| What it is | Full URL to `/auth/v1/verify` | Bare hash, you build the URL | Six-digit number |
| Email opened on another device | Fails, session lands on the wrong device | Fails, same reason | Works |
| Mail scanner pre-fetches the URL | Token burned, real click shows expired | Token burned, same | Nothing to burn |
| Mobile | Needs universal links, which need an Apple Developer account | Same | Nothing to set up |

The Apple Developer account is already the blocker for Apple and Google sign-in
(`docs/auth-status.md`). Choosing links would have put email auth behind it too.

The concierge onboarding path is the decisive case: Ryan is on the laptop, the
venue owner reads the email on their phone. A link authenticates the phone. A
code the owner reads aloud authenticates the laptop.

## Files to dashboard mapping

Dashboard is **Authentication → Emails**. Paste the file body, skipping the
leading HTML comment.

| File | Dashboard tab | Management API field | `verifyOtp` type |
| --- | --- | --- | --- |
| `confirm-signup.html` | Confirm signup | `mailer_templates_confirmation_content` | `email` |
| `magic-link.html` | Magic Link | `mailer_templates_magic_link_content` | `email` |
| `invite.html` | Invite user | `mailer_templates_invite_content` | `invite` |
| `email-change.html` | Change Email Address | `mailer_templates_email_change_content` | `email_change` |
| `recovery.html` | Reset Password | `mailer_templates_recovery_content` | `recovery` |

Suggested subjects:

- Confirm signup: `Your Aventure code`
- Magic Link: `Your Aventure sign-in code`
- Invite user: `You are invited to Aventure`
- Change Email Address: `Confirm your new Aventure email`
- Reset Password: `Your Aventure sign-in code`

Keep the word "code" in the subject. Owners scanning a phone lock screen should
know what the email is before opening it.

## Settings that keep this from silently breaking

All of the below is **applied live** as of 2026-08-04, verified by reading the
config back after the write.

Authentication → Sign In / Providers → Email:

- **Email OTP expiration: 600 seconds.** Was 3600. An hour-long code is the real
  cost of dropping links, so it was shortened.
- **Email OTP length: 6.** Was **8**, which is how this got found. `auth-otp.tsx`
  truncates input at six digits and gates submit on `code.length === 6`, so the
  consumer app could not accept an eight-digit code at all: the button never
  enabled. `LoginScreen.tsx` had already been patched around it locally with
  `maxLength={10}`. Combined with Confirm signup sending no code whatsoever,
  mobile email sign-in was broken on both the new-user and returning-user path.
  If you ever raise this again, fix `auth-otp.tsx:45` and `:111` in the same
  commit.
- **Confirm email: on.** This is what routes new addresses through Confirm
  signup rather than creating unverified accounts.

Authentication → URL Configuration:

- **Site URL:** `https://aventure-venue.vercel.app`
- **Redirect allow-list:** `https://aventure-venue.vercel.app/**`,
  `http://localhost:5174/**`

No Vercel preview pattern is on the allow-list. That is fine while nothing
passes `emailRedirectTo`, but add `https://*-aventure.vercel.app/**` before
enabling OAuth, or preview-branch sign-in will fall back to Site URL.

The allow-list is not on the code path at all now, since no client passes
`emailRedirectTo`. Keep it populated anyway so OAuth (Apple, Google) has correct
entries when those land, and so nothing falls back to Site URL unnoticed.

Rate limit (Authentication → Rate Limits) is at 30 emails/hour, raised from the
built-in 2/hour. A multi-venue onboarding afternoon needs the headroom.

## Verifying a change

Send yourself one of each and check the code arrives with no link, then:

```
node apps/mobile/scripts/verify-auth-rls.mjs
```

That script uses `admin.generateLink` and reads `properties.email_otp`, so it
proves `verifyOtp` end to end against the live project. It bypasses templates
entirely, which means it stays green even if a template is wrong. Read the
actual email too.
