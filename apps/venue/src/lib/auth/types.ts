/**
 * Auth failure taxonomy for the venue app.
 *
 * Deliberately identical in shape to apps/mobile/src/lib/auth/types.ts: both
 * apps talk to the same GoTrue instance and get the same error codes back, so
 * one taxonomy serves both. Kept as a separate file rather than imported across
 * the app boundary because apps/mobile is excluded from the bun workspace and
 * carries React Native imports the web build cannot resolve.
 *
 * The venue app signs in with email OTP only. Password was the 2026-06-23
 * decision, made when auth was a stub; it needs forgot-password, which needs
 * transactional email, which is not configured (docs/auth-status.md lists
 * custom SMTP as not completed). OTP is already shipped and live-verified on
 * the crew side, and it is the same mechanism the tokenized doorbell needs.
 */
export type AuthFailureKind =
  | "otp_expired"
  | "not_confirmed"
  | "rate_limited"
  | "user_banned"
  | "network"
  | "server_error"
  | "pre_supabase"
  | "unknown";

export type AuthFailure = {
  kind: AuthFailureKind;
  /** User-facing copy, safe to render. No em dashes, no server message text. */
  message: string;
  /** The error.code it was mapped from, for logging. Null for pre_supabase. */
  code: string | null;
};
