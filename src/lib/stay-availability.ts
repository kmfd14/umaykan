import { addDaysIso } from "@/lib/dates";
import type { BookingLine, RateItem } from "@/lib/types";

/** Statuses that take inventory for guest search results. */
export const LISTING_HOLD_STATUSES = [
  "reserved",
  "confirmed",
  "checked_in",
] as const;

/** Statuses that take inventory when creating a hold (includes open inquiries). */
export const SERVER_HOLD_STATUSES = [
  "inquiry",
  "reserved",
  "confirmed",
  "checked_in",
] as const;

export type AvailabilityBooking = {
  id: string;
  check_in: string;
  check_out: string;
  status: string;
  rate_item_id: string | null;
  addon_snapshot: string;
};

export type StayOffer = RateItem & { remaining: number };

export type StayQtyLine = {
  stay: Pick<
    RateItem,
    | "id"
    | "name"
    | "capacity"
    | "extra_pax_max"
    | "extra_pax_fee_centavos"
    | "extra_bed_addon_id"
  >;
  quantity: number;
};

export type ExtraPaxPlan = {
  /** Guests beyond sum(base capacity × qty). */
  extraGuests: number;
  /** Max sleep including extra-pax headroom. */
  maxBeds: number;
  /** Base beds without extras. */
  baseBeds: number;
  /** Required extra-bed add-on quantities by addon id. */
  extraBedQtyByAddonId: Record<string, number>;
  /** Per-stay extra guest counts (for fee lines). */
  extraByStayId: Record<string, number>;
};

export function parseBookingLines(snapshot: string | null | undefined): BookingLine[] {
  if (!snapshot?.trim()) return [];
  try {
    const parsed = JSON.parse(snapshot) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => {
        if (!row || typeof row !== "object") return null;
        const r = row as Record<string, unknown>;
        const id = String(r.id ?? "");
        const quantity = Math.max(0, Number(r.quantity) || 0);
        if (!id || quantity < 1) return null;
        const kindRaw = String(r.kind ?? "");
        const kind =
          kindRaw === "stay" || kindRaw === "addon" ? kindRaw : undefined;
        return {
          kind,
          id,
          name: String(r.name ?? ""),
          quantity,
          amount_centavos: Math.max(0, Number(r.amount_centavos) || 0),
        } satisfies BookingLine;
      })
      .filter(Boolean) as BookingLine[];
  } catch {
    return [];
  }
}

/** Nights occupied: [checkIn, checkOut). */
export function nightsInRange(checkIn: string, checkOut: string): string[] {
  if (!checkIn || !checkOut || checkOut <= checkIn) return [];
  const nights: string[] = [];
  let cursor = checkIn;
  while (cursor < checkOut) {
    nights.push(cursor);
    cursor = addDaysIso(cursor, 1);
    if (nights.length > 366) break;
  }
  return nights;
}

/** Base capacity plus optional extra-pax headroom per unit. */
export function effectiveCapacity(
  stay: Pick<RateItem, "capacity" | "extra_pax_max">,
): number {
  return Math.max(1, stay.capacity) + Math.max(0, stay.extra_pax_max);
}

/** Units of `rateItemId` consumed by one booking on overlapping nights. */
export function unitsConsumedForRate(
  booking: AvailabilityBooking,
  rateItemId: string,
): number {
  const lines = parseBookingLines(booking.addon_snapshot);
  const stayQty = lines
    .filter((l) => (l.kind ?? "addon") === "stay" && l.id === rateItemId)
    .reduce((sum, l) => sum + l.quantity, 0);
  if (stayQty > 0) return stayQty;
  if (booking.rate_item_id === rateItemId) return 1;
  return 0;
}

function bookingOverlapsNight(
  booking: AvailabilityBooking,
  night: string,
): boolean {
  return booking.check_in <= night && booking.check_out > night;
}

export function remainingUnits(
  rateItemId: string,
  unitsCount: number,
  checkIn: string,
  checkOut: string,
  bookings: AvailabilityBooking[],
): number {
  const capacity = Math.max(1, unitsCount);
  const nights = nightsInRange(checkIn, checkOut);
  if (nights.length === 0) return 0;
  let minFree = capacity;
  for (const night of nights) {
    let used = 0;
    for (const booking of bookings) {
      if (!bookingOverlapsNight(booking, night)) continue;
      used += unitsConsumedForRate(booking, rateItemId);
    }
    minFree = Math.min(minFree, Math.max(0, capacity - used));
  }
  return minFree;
}

/**
 * Stays with remaining inventory that can help cover `guests` when combined.
 * A 12-pax and 4-pax villa both list for 16 guests when both are free.
 * Returns [] if the pool cannot sleep everyone (including extra-pax headroom).
 */
export function listAvailableStays(
  stays: RateItem[],
  guests: number,
  checkIn: string,
  checkOut: string,
  bookings: AvailabilityBooking[],
): StayOffer[] {
  const pax = Math.max(1, guests);
  const offers: StayOffer[] = [];
  for (const stay of stays) {
    if (stay.kind !== "stay" || !stay.active) continue;
    const remaining = remainingUnits(
      stay.id,
      stay.units_count,
      checkIn,
      checkOut,
      bookings,
    );
    if (remaining < 1) continue;
    offers.push({ ...stay, remaining });
  }
  const poolBeds = offers.reduce(
    (sum, o) => sum + effectiveCapacity(o) * o.remaining,
    0,
  );
  if (poolBeds < pax) return [];
  return offers;
}

/** Allocate guests across selected stays; extras need extra-bed add-ons. */
export function planExtraPax(
  lines: StayQtyLine[],
  guests: number,
): ExtraPaxPlan {
  const pax = Math.max(1, guests);
  const baseBeds = lines.reduce(
    (sum, row) => sum + Math.max(1, row.stay.capacity) * Math.max(0, row.quantity),
    0,
  );
  const maxBeds = lines.reduce(
    (sum, row) =>
      sum + effectiveCapacity(row.stay) * Math.max(0, row.quantity),
    0,
  );
  let extraNeeded = Math.max(0, pax - baseBeds);
  const extraByStayId: Record<string, number> = {};
  const extraBedQtyByAddonId: Record<string, number> = {};

  // Prefer stays with explicit extra-pax headroom first (larger headroom first).
  const ordered = [...lines].sort((a, b) => {
    const ha = Math.max(0, a.stay.extra_pax_max) * a.quantity;
    const hb = Math.max(0, b.stay.extra_pax_max) * b.quantity;
    return hb - ha;
  });

  for (const row of ordered) {
    if (extraNeeded < 1) break;
    const headroom = Math.max(0, row.stay.extra_pax_max) * Math.max(0, row.quantity);
    const take = Math.min(extraNeeded, headroom);
    if (take < 1) continue;
    extraByStayId[row.stay.id] = (extraByStayId[row.stay.id] ?? 0) + take;
    const addonId = row.stay.extra_bed_addon_id?.trim();
    if (addonId) {
      extraBedQtyByAddonId[addonId] =
        (extraBedQtyByAddonId[addonId] ?? 0) + take;
    }
    extraNeeded -= take;
  }

  return {
    extraGuests: Math.max(0, pax - baseBeds),
    maxBeds,
    baseBeds,
    extraBedQtyByAddonId,
    extraByStayId,
  };
}

export function assertStayInventory(input: {
  stays: RateItem[];
  stayLines: { id: string; quantity: number }[];
  checkIn: string;
  checkOut: string;
  bookings: AvailabilityBooking[];
}): void {
  for (const line of input.stayLines) {
    const qty = Math.max(0, line.quantity);
    if (qty < 1) continue;
    const stay = input.stays.find((s) => s.id === line.id);
    if (!stay || stay.kind !== "stay") {
      throw Object.assign(new Error("stay_not_found"), { status: 400 });
    }
    const free = remainingUnits(
      stay.id,
      stay.units_count,
      input.checkIn,
      input.checkOut,
      input.bookings,
    );
    if (qty > free) {
      throw Object.assign(new Error("dates_overlap_existing_booking"), {
        status: 409,
      });
    }
  }
}
