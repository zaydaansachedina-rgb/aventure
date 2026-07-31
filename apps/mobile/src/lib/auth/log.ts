/**
 * Observability for auth failures. Nothing else in this app logs or
 * surfaces auth errors anywhere, and a broken signup path in production is
 * invisible until a user reports it.
 *
 * Deliberately narrow: provider + error.code only, never the full error
 * object (AuthApiError can carry request details and PII). This function is
 * the single choke point: when a real error tracker (Sentry or similar)
 * gets wired, it plugs in here and every call site is already covered.
 */
import type { AuthProviderId } from "./types";

export function logAuthFailure(provider: AuthProviderId, code: string | null): void {
  console.warn(`[auth] sign_in_failed provider=${provider} code=${code ?? "none"}`);
}
