/** Guest-facing fact lines for a room or villa. */
export function stayFactLines(stay: {
  capacity: number;
  area_sqm?: number | null;
  description?: string | null;
}): string[] {
  const lines: string[] = [`Up to ${stay.capacity} guests`];
  const sqm = Number(stay.area_sqm ?? 0);
  if (sqm > 0) {
    lines.push(`${sqm} sq m`);
  }
  const bits = String(stay.description ?? "")
    .split(/\s*[·•|;]\s*|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const bit of bits) {
    if (/^(up to\s+)?\d+\s+(guests?|pax)$/i.test(bit)) continue;
    if (/^sleeps?\s+\d+$/i.test(bit)) continue;
    if (/^\d+\s*sq\.?\s*m/i.test(bit)) continue;
    lines.push(bit);
  }
  return lines;
}
