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
import { supabase } from "../../lib/supabase.js";
import { mapAuthError } from "../../lib/auth/errors.js";

type Stage = "email" | "code";

export function LoginScreen() {
  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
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
    if (!begin()) return;
    try {
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          // Where the magic link in the email comes back to.
          //
          // Supabase's default email template sends a LINK, not just a code,
          // and without this it builds that link from the project's Site URL.
          // A default Site URL of http://localhost:3000 means the email works
          // perfectly and then lands the venue on a page that does not exist.
          //
          // Using the current origin means the same build works on localhost,
          // on a Vercel preview, and in production without a rebuild. The URL
          // must still be on the Supabase redirect allow-list, otherwise
          // Supabase silently falls back to Site URL.
          emailRedirectTo: window.location.origin,
        },
      });
      if (sendError) throw sendError;
      setStage("code");
      // Names both routes in, because which one the email actually contains
      // depends on the Supabase email template. The default template sends a
      // link; a template using {{ .Token }} sends the six-digit code. Telling
      // the venue about both means the screen is correct either way.
      setNotice(
        `Sent to ${email.trim()}. Tap the link in the email, or enter the code below. Both expire in a few minutes.`,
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
            ? "We will email you a sign-in link and a code. No password to remember."
            : notice}
        </p>

        <form
          className="mt-6 flex flex-col gap-4"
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
