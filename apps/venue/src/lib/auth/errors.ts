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
  // Fetch-level failure: the request never got a clean response from Supabase
  // (offline, DNS, TLS). Distinct from a wrong code.
  if (isAuthRetryableFetchError(error)) {
    return {
      kind: "network",
      message: "No connection. Check your network and try again.",
      code: null,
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
