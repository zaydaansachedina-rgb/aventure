/**
 * Maps any thrown/returned auth error to one AuthFailure, branching on
 * error.code from AuthApiError. Never on error.message: Supabase's own docs are
 * explicit that message text is not a stable contract and code is. The code
 * union is ErrorCode from @supabase/auth-js (the server may return codes newer
 * than the SDK, which fall through to `unknown` by design).
 *
 * Ported from apps/mobile/src/lib/auth/errors.ts, which was verified against
 * the installed auth-js ErrorCode union. Same GoTrue instance, same codes.
 */
import { isAuthApiError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import type { AuthFailure } from "./types.js";

export function mapAuthError(error: unknown): AuthFailure {
  // auth-js throws AuthRetryableFetchError for two unrelated situations and
  // distinguishes them ONLY by status: 0 when fetch itself rejected (offline,
  // DNS, TLS, CSP), and the real code when the server answered 500-504 or one
  // of the Cloudflare 52x. See NETWORK_ERROR_CODES in auth-js lib/fetch.js.
  //
  // Collapsing both into "check your network" is actively harmful. A broken
  // SMTP config makes GoTrue return 500 "Error sending magic link email", and
  // this screen then told an operator with perfect connectivity to check their
  // network. That cost a real debugging session. Split them.
  if (isAuthRetryableFetchError(error)) {
    const status = error.status ?? 0;
    if (status === 0) {
      return {
        kind: "network",
        message: "No connection. Check your network and try again.",
        code: null,
      };
    }
    return {
      kind: "server_error",
      // Does not invite an immediate retry. A 5xx here is nearly always our
      // mail provider refusing the send, so retrying hits the identical broken
      // config and spends the venue's rate limit for nothing.
      message:
        "We could not send that email. This is a problem on our side, not with your account. Please let us know if it keeps happening.",
      code: `http_${status}`,
    };
  }

  if (isAuthApiError(error)) {
    switch (error.code) {
      // GoTrue returns this one code whether the code expired or was simply
      // wrong, so the copy covers both and offers an instant resend.
      case "otp_expired":
        return {
          kind: "otp_expired",
          message: "That code is expired or incorrect. Request a new one below.",
          code: error.code,
        };
      case "email_not_confirmed":
        return {
          kind: "not_confirmed",
          message: "Enter the code we sent you to confirm it is really you.",
          code: error.code,
        };
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return {
          kind: "rate_limited",
          // Not "a minute". Supabase's built-in email sender allows only a
          // couple of messages per hour, so telling someone to wait a minute
          // sends them straight back into the same wall. Name the real cause.
          message:
            "Email limit reached. Supabase's built-in sender allows only a few messages per hour. Wait about an hour, or set up custom SMTP to remove the limit.",
          code: error.code,
        };
      case "user_banned":
        return {
          kind: "user_banned",
          message: "This account has been blocked. Contact us if you think that is a mistake.",
          code: error.code,
        };
      default:
        // A 500 (for example a broken server-side trigger at signup) or a code
        // the SDK does not know yet. Never auto-retried: the signup may have
        // partially succeeded server-side, and a blind retry can collide with
        // the partially-created identity.
        return {
          kind: "unknown",
          message: "Something went wrong on our end. Please try again in a moment.",
          code: error.code ?? "unexpected_failure",
        };
    }
  }

  // Anything else never carried a Supabase error.code, so by definition it was
  // thrown before Supabase was called. Its own catch path, not the taxonomy
  // above.
  return {
    kind: "pre_supabase",
    message: "Sign-in did not complete. Nothing was sent or saved; you can try again.",
    code: null,
  };
}
