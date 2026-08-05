// Phone numbers, stored as E.164 and nothing else.
//
// The old rule was isLikelyPhone(): 7 to 15 digits after stripping punctuation.
// It accepted 437607178 -- nine digits, one short of a real Toronto number --
// into this project's live data, sitting next to the correct 4376071789. That
// venue's doorbell could never ring, and nothing would ever have said so.
//
// Deliberately not libphonenumber. That library is ~150kB for a dashboard whose
// founding cohort is entirely in the GTA, and the +1 rules are three lines. When
// a venue outside NANP signs up, swap this file, not the call sites.

/** Matches the venues_doorbell_phone_e164 CHECK exactly. Keep them in step. */
const E164 = /^\+[1-9]\d{7,14}$/;

export function isE164(value: string): boolean {
  return E164.test(value);
}

/**
 * Best-effort normalisation. Returns null when the input cannot be read as a
 * phone number, which the caller must surface rather than swallow: a null here
 * is the difference between a doorbell that rings and one that does not.
 */
export function toE164(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Already international. Trust the country code, strip the formatting.
  if (trimmed.startsWith("+")) {
    const candidate = `+${trimmed.slice(1).replace(/\D/g, "")}`;
    return isE164(candidate) ? candidate : null;
  }

  const digits = trimmed.replace(/\D/g, "");

  // Ten bare digits in a +1 country is a NANP number missing its country code.
  // Safe to infer. Nine digits is not a number missing a code, it is a number
  // missing a digit, and guessing which one is how you invent a wrong number
  // that looks right.
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;

  return null;
}

/** "+14165550148" -> "+1 416 555 0148". Display only; never store this. */
export function formatPhone(e164: string): string {
  if (!isE164(e164)) return e164;
  const digits = e164.slice(1);
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return e164;
}
