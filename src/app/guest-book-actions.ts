"use server";

import { redirect } from "next/navigation";
import {
  createGuestHold,
  listAvailabilityBookings,
} from "@/lib/bookings";
import { manilaTodayIso } from "@/lib/dates";
import { centavosToPesos } from "@/lib/money";
import {
  getRateItem,
  listActiveAddons,
  listActiveStays,
} from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { quoteStay } from "@/lib/stay-quote";
import {
  LISTING_HOLD_STATUSES,
  listAvailableStays,
  planExtraPax,
  remainingUnits,
  SERVER_HOLD_STATUSES,
} from "@/lib/stay-availability";
import type { BookingLine } from "@/lib/types";

export async function actionListAvailableStays(input: {
  slug: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}): Promise<
  | {
      ok: true;
      stays: {
        id: string;
        name: string;
        description: string;
        capacity: number;
        area_sqm: number;
        units_count: number;
        extra_pax_max: number;
        extra_pax_fee_centavos: number;
        extra_bed_addon_id: string | null;
        unit_type: string;
        weekday_rate_centavos: number;
        weekend_rate_centavos: number;
        remaining: number;
      }[];
    }
  | { ok: false; error: string }
> {
  const resort = await getResortBySlug(input.slug);
  if (!resort) return { ok: false, error: "Place not found" };
  const today = manilaTodayIso();
  if (!input.checkIn || input.checkIn < today) {
    return { ok: false, error: "Check-in cannot be a past date" };
  }
  if (!input.checkOut || input.checkOut <= input.checkIn) {
    return { ok: false, error: "Check-out must be after check-in" };
  }
  const guests = Math.max(1, Math.floor(Number(input.guests) || 1));
  const stays = await listActiveStays(resort.id);
  const bookings = await listAvailabilityBookings(
    resort.id,
    input.checkIn,
    input.checkOut,
    [...LISTING_HOLD_STATUSES],
  );
  const offers = listAvailableStays(
    stays,
    guests,
    input.checkIn,
    input.checkOut,
    bookings,
  );
  return {
    ok: true,
    stays: offers.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      capacity: s.capacity,
      area_sqm: s.area_sqm,
      units_count: s.units_count,
      extra_pax_max: s.extra_pax_max,
      extra_pax_fee_centavos: s.extra_pax_fee_centavos,
      extra_bed_addon_id: s.extra_bed_addon_id,
      unit_type: s.unit_type,
      weekday_rate_centavos: s.weekday_rate_centavos,
      weekend_rate_centavos: s.weekend_rate_centavos,
      remaining: s.remaining,
    })),
  };
}

export async function actionCreateGuestHold(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const accepted = String(formData.get("acceptTerms") ?? "") === "on";
  const signature = String(formData.get("terms_signature") ?? "").trim();

  if (!accepted) {
    return {
      ok: false as const,
      error: "Check the box to accept the terms",
    };
  }
  if (signature.length < 2) {
    return {
      ok: false as const,
      error: "Type your full name as a digital signature",
    };
  }

  const resort = await getResortBySlug(slug);
  if (!resort) return { ok: false as const, error: "Place not found" };
  if (!resort.terms_and_conditions.trim()) {
    return {
      ok: false as const,
      error: "This place has not published terms yet",
    };
  }

  const catalogStays = await listActiveStays(resort.id);
  const checkIn = String(formData.get("check_in") ?? "");
  const checkOut = String(formData.get("check_out") ?? "");
  const today = manilaTodayIso();
  if (!checkIn || checkIn < today) {
    return {
      ok: false as const,
      error: "Check-in cannot be a past date",
    };
  }
  if (!checkOut || checkOut <= checkIn) {
    return {
      ok: false as const,
      error: "Check-out must be after check-in",
    };
  }
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) {
    return { ok: false as const, error: "Check-out must be after check-in" };
  }

  const guests = Number(formData.get("guests_count") ?? 1);
  if (!Number.isFinite(guests) || guests < 1) {
    return { ok: false as const, error: "Guests must be at least 1" };
  }
  const guestPhone = String(formData.get("guest_phone") ?? "");
  if (guestPhone.replace(/\D/g, "").length < 7) {
    return { ok: false as const, error: "A mobile number is required" };
  }

  let requestedStays: { id: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("staysJson") ?? "[]")) as {
      id?: string;
      quantity?: number;
    }[];
    if (Array.isArray(parsed)) {
      requestedStays = parsed
        .map((row) => ({
          id: String(row.id ?? ""),
          quantity: Math.max(0, Number(row.quantity) || 0),
        }))
        .filter((row) => row.id && row.quantity > 0);
    }
  } catch {
    requestedStays = [];
  }

  // Legacy single stay
  if (requestedStays.length === 0) {
    const rateItemId = String(formData.get("rateItemId") ?? "").trim();
    if (rateItemId) {
      requestedStays = [{ id: rateItemId, quantity: 1 }];
    }
  }
  if (requestedStays.length === 0) {
    return { ok: false as const, error: "Choose a room or villa to book" };
  }

  const stayLines: BookingLine[] = [];
  let stayTotalCentavos = 0;
  const resolvedStays: { stay: (typeof catalogStays)[number]; quantity: number }[] =
    [];

  const serverBookings = await listAvailabilityBookings(
    resort.id,
    checkIn,
    checkOut,
    [...SERVER_HOLD_STATUSES],
  );

  for (const req of requestedStays) {
    const stay =
      (await getRateItem(req.id, resort.id)) ??
      catalogStays.find((s) => s.id === req.id) ??
      null;
    if (!stay || stay.kind !== "stay" || !stay.active) {
      return { ok: false as const, error: "Choose a room or villa to book" };
    }
    const free = remainingUnits(
      stay.id,
      stay.units_count,
      checkIn,
      checkOut,
      serverBookings,
    );
    const quantity = Math.min(req.quantity, free, stay.units_count);
    if (quantity < 1) {
      return {
        ok: false as const,
        error: `${stay.name} is not available for those dates`,
      };
    }
    const quoted = quoteStay({
      checkIn,
      checkOut,
      weekdayCentavos: stay.weekday_rate_centavos,
      weekendCentavos: stay.weekend_rate_centavos,
    });
    if (!quoted) {
      return { ok: false as const, error: "Check-out must be after check-in" };
    }
    const amount = quoted.total * quantity;
    stayTotalCentavos += amount;
    resolvedStays.push({ stay, quantity });
    stayLines.push({
      kind: "stay",
      id: stay.id,
      name: stay.name,
      quantity,
      amount_centavos: amount,
    });
  }

  const paxPlan = planExtraPax(
    resolvedStays.map((r) => ({ stay: r.stay, quantity: r.quantity })),
    guests,
  );
  if (guests > paxPlan.maxBeds) {
    return {
      ok: false as const,
      error: `Guests must be at most ${paxPlan.maxBeds} for the selected stays`,
    };
  }
  if (paxPlan.extraGuests > 0) {
    for (const row of resolvedStays) {
      const need = paxPlan.extraByStayId[row.stay.id] ?? 0;
      if (need < 1) continue;
      if (!row.stay.extra_bed_addon_id) {
        return {
          ok: false as const,
          error: `${row.stay.name} needs an extra-bed add-on for extra guests`,
        };
      }
    }
  }

  const catalogAddons = await listActiveAddons(resort.id);
  let requestedAddons: { id: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("addonsJson") ?? "[]")) as {
      id?: string;
      quantity?: number;
    }[];
    if (Array.isArray(parsed)) {
      requestedAddons = parsed
        .map((row) => ({
          id: String(row.id ?? ""),
          quantity: Math.max(0, Number(row.quantity) || 0),
        }))
        .filter((row) => row.id && row.quantity > 0);
    }
  } catch {
    requestedAddons = [];
  }

  // Merge required extra-bed quantities into requested add-ons.
  const addonQtyMap = new Map<string, number>();
  for (const req of requestedAddons) {
    addonQtyMap.set(req.id, (addonQtyMap.get(req.id) ?? 0) + req.quantity);
  }
  for (const [addonId, qty] of Object.entries(paxPlan.extraBedQtyByAddonId)) {
    addonQtyMap.set(addonId, Math.max(addonQtyMap.get(addonId) ?? 0, qty));
  }

  const addonLines: BookingLine[] = [];
  for (const [id, qty] of addonQtyMap) {
    const item = catalogAddons.find((a) => a.id === id);
    if (!item) {
      if (paxPlan.extraBedQtyByAddonId[id]) {
        return {
          ok: false as const,
          error: "Required extra-bed add-on is missing from the pricelist",
        };
      }
      continue;
    }
    const quantity = Math.min(qty, Math.max(1, item.capacity));
    if (quantity < (paxPlan.extraBedQtyByAddonId[id] ?? 0)) {
      return {
        ok: false as const,
        error: `Need ${paxPlan.extraBedQtyByAddonId[id]} × ${item.name} for extra guests`,
      };
    }
    addonLines.push({
      kind: "addon",
      id: item.id,
      name: item.name,
      quantity,
      amount_centavos: item.weekday_rate_centavos * quantity,
    });
  }

  // Extra pax fees (per night × extra guests), on top of extra-bed add-ons.
  for (const row of resolvedStays) {
    const extra = paxPlan.extraByStayId[row.stay.id] ?? 0;
    if (extra < 1 || row.stay.extra_pax_fee_centavos < 1) continue;
    addonLines.push({
      kind: "addon",
      id: `extra_pax:${row.stay.id}`,
      name: `Extra guest (${row.stay.name})`,
      quantity: extra,
      amount_centavos: row.stay.extra_pax_fee_centavos * extra * nights,
    });
  }

  const addonsTotal = addonLines.reduce((s, l) => s + l.amount_centavos, 0);
  const totalCentavos = stayTotalCentavos + addonsTotal;
  const depositCentavos = Math.max(Math.round(totalCentavos / 2), 1);

  const unitLabel = stayLines
    .map((l) => (l.quantity > 1 ? `${l.name} ×${l.quantity}` : l.name))
    .join(", ");
  const snapshot = JSON.stringify([...stayLines, ...addonLines]);

  let token: string;
  try {
    const booking = await createGuestHold({
      resortId: resort.id,
      guest_name: String(formData.get("guest_name") ?? ""),
      guest_phone: guestPhone,
      check_in: checkIn,
      check_out: checkOut,
      guests_count: guests,
      total_amount: centavosToPesos(totalCentavos),
      deposit_amount: centavosToPesos(depositCentavos),
      terms_signature: signature,
      terms_text: resort.terms_and_conditions,
      rateItemId: stayLines[0]?.id ?? null,
      unitLabel,
      addonSnapshot: snapshot,
      stayLines: stayLines.map((l) => ({ id: l.id, quantity: l.quantity })),
    });
    token = booking.public_token;
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not create hold";
    return {
      ok: false as const,
      error:
        message === "dates_overlap_existing_booking"
          ? "Those dates overlap an existing stay. Pick another range."
          : message,
    };
  }
  redirect(`/b/${token}`);
}

function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`);
  const b = Date.parse(`${checkOut}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}
