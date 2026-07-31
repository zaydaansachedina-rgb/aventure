/**
 * Email OTP sign-in. OTP rather than password: one code-entry UI pattern
 * covers email now and phone later, and there is no password to leak or
 * reset. Apple / Google / phone slot in next to this file as their own
 * provider modules feeding the same AuthProvider, not by restructuring it.
 *
 * Both functions THROW the raw error; screens map it through mapAuthError
 * (branching on error.code) and log it through logAuthFailure. Keeping the
 * mapping at the screen edge means the same call can render different
 * states in different contexts (first send vs. resend).
 */
import { supabase } from "@/lib/supabase";

/**
 * Sends a 6-digit code to the given address. shouldCreateUser is true so
 * first-time signups and returning sign-ins share this one path (automatic
 * account linking on a verified email match is Supabase's default).
 */
export async function sendEmailOtp(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

/**
 * Verifies the code from the email. On success supabase-js persists the
 * session and fires SIGNED_IN, which AuthProvider uses to route onward; the
 * caller does not navigate manually.
 */
export async function verifyEmailOtp(email: string, token: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}
