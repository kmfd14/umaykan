/** 8-character alphanumeric booking reference (no ambiguous 0/O/1/I). */
const BOOKING_REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateBookingNumber(): string {
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += BOOKING_REF_ALPHABET[
      Math.floor(Math.random() * BOOKING_REF_ALPHABET.length)
    ]!;
  }
  return out;
}

export function normalizeBookingNumber(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]+/g, "");
}

export function isValidBookingNumber(value: string): boolean {
  return /^[A-Z0-9]{8}$/.test(normalizeBookingNumber(value));
}

/** Last token of the guest name, trimmed and lowercased. */
export function guestLastName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] ?? "").toLowerCase();
}

export function lastNamesMatch(
  guestFullName: string,
  submittedLastName: string,
): boolean {
  const expected = guestLastName(guestFullName);
  const given = submittedLastName.trim().toLowerCase();
  if (!expected || !given) return false;
  return expected === given;
}
