/** Human-facing booking number shown on receipts (e.g. BL7K2M9Q). */
export function generateBookingNumber(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "BL";
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]!;
  }
  return out;
}

export function normalizeBookingNumber(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]+/g, "");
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
