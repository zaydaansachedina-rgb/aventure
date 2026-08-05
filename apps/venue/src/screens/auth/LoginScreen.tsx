/**
 * V0b sign-in. Email OTP, two steps in one screen: enter email, then enter the
 * six-digit code.
 *
 * Not password, despite the 2026-06-23 decision. That call was made while auth
 * was a stub. Password requires forgot-password, which requires transactional
 * email, and custom SMTP is listed as not completed in docs/auth-status.md.
 * Supabase's built-in sender is rate limited, so onboarding several founding
 * venues in one afternoon would fail most of them, on the exact day the
 * relationship is formed. OTP has no reset surface at all: the mailbox is the
 * credential.
 *
 * Signup and sign-in are the same flow here. shouldCreateUser stays true so a
 * founding venue can arrive from an invite and sign in with one path. The
 * account becomes a venue only by completing onboarding, which is what the
 * route guard keys on.
 */
import { useRef, useState } from "react";
import { Button } from "@aventure/shared/design";
import { Field } from "../../onboarding/components/Field.js";
import { isEmail } from "../../lib/email.js";
import { supabase } from "../../lib/supabase.js";
import { mapAuthError } from "../../lib/auth/errors.js";

type Stage = "email" | "code";

/**
 * Where we are in the two-step sign-in, kept across leaving the page entirely.
 *
 * This screen sends a code to an inbox and then asks for it, so the one action
 * the flow REQUIRES is leaving. With stage and email in useState alone, coming
 * back dropped the owner on the email step and made them retype their address
 * to enter a code they had already gone and fetched.
 *
 * localStorage, NOT sessionStorage. The first version of this used
 * sessionStorage on the reasoning that a half-finished sign-in should not
 * outlive its tab. That was tidy and it broke the exact case the fix existed
 * for: sessionStorage is scoped to ONE TAB, and on a phone, going to the mail
 * app and back is very often not the same tab. The browser evicts it under
 * memory pressure, or tapping through opens a fresh one. Resuming worked on a
 * reload and failed the moment anyone actually did the thing.
 *
 * The TTL below is what provides the hygiene, not the storage type. What
 * survives is an email address for under an hour, not a credential; the code
 * itself only ever exists in the owner's inbox.
 */
const PENDING_KEY = "aventure.venue.pendingSignIn";
// Supabase OTPs last about an hour. Past that, resuming would drop someone onto
// a code field whose code is already dead, which is worse than starting over.
const PENDING_TTL_MS = 55 * 60 * 1000;

type Pending = { email: string; sentAt: number };

function readPending(): Pending | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Pending;
    if (!parsed?.email || Date.now() - parsed.sentAt > PENDING_TTL_MS) {
      localStorage.removeItem(PENDING_KEY);
      return null;
    }
    return parsed;
  } catch {
    // Private browsing can throw on localStorage. Losing the resume is a worse
    // sign-in, not a broken one.
    return null;
  }
}

function writePending(value: Pending | null) {
  try {
    if (value) localStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    /* see readPending */
  }
}

export function LoginScreen() {
  // Read once during the initial render, not in an effect: an effect would paint
  // the email step first and then snap to the code step, which reads as the app
  // losing the sign-in and then changing its mind.
  const [resumed] = useState(readPending);
  const [stage, setStage] = useState<Stage>(resumed ? "code" : "email");
  const [email, setEmail] = useState(resumed?.email ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    resumed
      ? `Enter the six-digit code we sent to ${resumed.email}. If it has expired, request a new one below.`
      : null,
  );
  // Ref-backed rather than state-backed: a double-click fires both handlers in
  // the same tick, before a state update has re-rendered the disabled button.
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);

  function begin() {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError(null);
    return true;
  }

  function end() {
    pending.current = false;
    setBusy(false);
  }

  async function sendCode() {
    if (!email.trim()) {
      setError("Enter the email you signed up with.");
      return;
    }
    // Checked here, in the app's own error slot, rather than left to the
    // browser. type="email" on a submitting form already blocked a malformed
    // address, but it did it with the native grey tooltip: different type from
    // the line above, positioned over the submit button, and gone on blur. Two
    // unrelated-looking errors for one field on the first screen a venue ever
    // sees. The form now carries noValidate so this is the only one.
    if (!isEmail(email)) {
      setError("That does not look like an email address. Check for a typo.");
      return;
    }
    if (!begin()) return;
    try {
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          // No emailRedirectTo, deliberately. Every auth template is on
          // {{ .Token }} and carries a six-digit code with no link in it, so
          // there is no redirect to aim. Passing one here would make Supabase
          // build a link the templates never render, and put this app back on
          // two verification paths.
          //
          // The code flow is what survives the cases that matter: a venue
          // reading the email on their phone while Ryan drives the laptop, and
          // a mail scanner that pre-fetches links and burns single-use tokens
          // before the owner ever clicks.
        },
      });
      if (sendError) throw sendError;
      // Recorded BEFORE the owner leaves to go and read it, because leaving is
      // the next thing the flow asks them to do.
      writePending({ email: email.trim(), sentAt: Date.now() });
      setStage("code");
      // One instruction, because there is now one thing in the email. The old
      // copy hedged across both template formats; naming a link that is no
      // longer sent would send the owner hunting for it.
      setNotice(
        `Sent to ${email.trim()}. Enter the six-digit code below. It expires in 10 minutes.`,
      );
    } catch (e) {
      setError(mapAuthError(e).message);
    } finally {
      end();
    }
  }

  async function verify() {
    if (!code.trim()) {
      setError("Enter the code from your email.");
      return;
    }
    if (!begin()) return;
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: "email",
      });
      if (verifyError) throw verifyError;
      // Signed in. Clear the resume marker so a later visit to /login starts
      // clean rather than resuming a sign-in that already succeeded.
      writePending(null);
      // No navigate() here. AuthProvider owns routing: it sees the session
      // arrive, resolves whether this account has a venue, and sends the owner
      // to the dashboard or to onboarding. Racing it from here would fight the
      // guard.
    } catch (e) {
      setError(mapAuthError(e).message);
    } finally {
      end();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-4 py-10 font-sans text-ink">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-ink">Aventure</span>
          <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-secondary">
            for venues
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold text-ink">
          {stage === "email" ? "Sign in" : "Check your email"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-dark">
          {stage === "email"
            // Names one thing, because the email contains one thing. All five
            // templates moved to {{ .Token }} with no links in d0ad949; this
            // line kept promising a link and would have sent a venue hunting an
            // email for something that is not in it.
            ? "We will email you a six-digit code. No password to remember."
            : notice}
        </p>

        <form
          className="mt-6 flex flex-col gap-4"
          // The shape check lives in sendCode so it renders in the same slot,
          // and with the same styling, as every other error on this screen.
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void (stage === "email" ? sendCode() : verify());
          }}
        >
          {stage === "email" ? (
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          ) : (
            <Field
              label="Sign-in code"
              // one-time-code lets iOS and Android offer the code from the
              // notification, which is most of the value of OTP on a phone.
              autoComplete="one-time-code"
              inputMode="numeric"
              // NOT 6. Supabase's OTP length is a project setting, and this
              // project issues 8 digits, so a maxLength of 6 silently truncated
              // the code as it was typed and every attempt failed as invalid.
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
          )}

          {error ? (
            <p role="alert" className="text-sm font-medium text-error">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={busy}>
            {busy
              ? stage === "email"
                ? "Sending..."
                : "Checking..."
              : stage === "email"
                ? "Email me a code"
                : "Sign in"}
          </Button>

          {stage === "code" ? (
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  // Explicitly starting over, so drop the resume marker too.
                  // Without this a reload would drag them back to the code step
                  // for the address they just said was the wrong one.
                  writePending(null);
                  setStage("email");
                  setCode("");
                  setError(null);
                  setNotice(null);
                }}
              >
                Use a different email
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => void sendCode()}>
                Resend code
              </Button>
            </div>
          ) : null}
        </form>
      </div>
    </main>
  );
}
