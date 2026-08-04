// Email addresses for the doorbell.
//
// Deliberately the same shape check as the database, and deliberately no
// stricter. venues_doorbell_email_shape and create_venue_from_onboarding both
// use ^[^@\s]+@[^@\s]+\.[^@\s]+$; if this file were fussier, a venue would be
// told their address is invalid by a form that the database would have accepted,
// and if it were looser the database would reject a submit the form had already
// blessed, with a Postgres error string for an explanation.
//
// No attempt at RFC 5322. The real validation is that a message arrives, which
// is what the test send in onboarding is for. This only catches the typo class
// that cannot possibly work: a missing @, a bare hostname, a stray space.

/** Matches venues_doorbell_email_shape exactly. Keep them in step. */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

/**
 * What gets stored. Trimmed, because a trailing space pasted from a contacts app
 * fails the shape check for a reason no owner could guess. Case is preserved:
 * the local part of an address is technically case-sensitive, and lowercasing
 * someone's mailbox to be tidy is not our call to make.
 */
export function normaliseEmail(input: string): string {
  return input.trim();
}
