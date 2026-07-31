/**
 * Auth provider identifiers, shared by the sign-in screens, the error
 * mapper, and the auth logger. Apple, Google, and phone are declared here
 * but not wired yet: adding one later means implementing its flow and
 * pointing a button at it, not touching this list's consumers.
 */
export type AuthProviderId = "apple" | "google" | "phone" | "email";

/**
 * The states a sign-in attempt can end in, mapped from error.code (never
 * from message text, which Supabase does not guarantee as a stable
 * contract). Screens render one state per kind; providers all funnel into
 * the same taxonomy so a new provider gets the same handling for free.
 *
 * - cancelled:        the user backed out of a native sheet or the flow;
 *                     return to the auth screen quietly, no error toast.
 * - otp_expired:      the code expired or was wrong (GoTrue returns this one
 *                     code for both); offer an instant resend.
 * - not_confirmed:    email_not_confirmed / phone_not_confirmed; send the
 *                     user back to the OTP entry step.
 * - rate_limited:     over_email_send_rate_limit / over_sms_send_rate_limit
 *                     / over_request_rate_limit; a "wait before retrying"
 *                     state, distinct from a generic error.
 * - user_banned:      the account is blocked; a distinct state, never
 *                     rendered as "wrong credentials".
 * - network:          the request never reached Supabase cleanly; show a
 *                     retry affordance, not a dead end.
 * - pre_supabase:     thrown before Supabase was ever called (native SDK
 *                     rejection, local validation). No error.code exists, so
 *                     it cannot join the Supabase taxonomy above and gets its
 *                     own catch path.
 * - unknown:          a 500 or an unrecognized code. Generic "something went
 *                     wrong", always logged, never auto-retried: the signup
 *                     may have partially succeeded server-side (identity
 *                     created, profiles row missing).
 */
export type AuthFailureKind =
  | "cancelled"
  | "otp_expired"
  | "not_confirmed"
  | "rate_limited"
  | "user_banned"
  | "network"
  | "pre_supabase"
  | "unknown";

export type AuthFailure = {
  kind: AuthFailureKind;
  /** User-facing copy, safe to render. No em dashes, no server message text. */
  message: string;
  /** The error.code it was mapped from, for logging. Null for pre_supabase. */
  code: string | null;
};
