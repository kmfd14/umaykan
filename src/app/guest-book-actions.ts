"use server";

import { redirect } from "next/navigation";
import { createGuestHold } from "@/lib/bookings";
import { manilaTodayIso } from "@/lib/dates";
import { centavosToPesos } from "@/lib/money";
import {
  getRateItem,
  listActiveAddons,
  listActiveStays,
} from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import type { BookingAddonLine } from "@/lib/types";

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

  const stays = await listActiveStays(resort.id);
  const rateItemId = String(formData.get("rateItemId") ?? "").trim();
  const stay =
    (rateItemId ? await getRateItem(rateItemId, resort.id) : null) ??
    stays[0] ??
    null;
  if (!stay || stay.kind !== "stay" || !stay.active) {
    return { ok: false as const, error: "Choose a room or villa to book" };
  }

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
  if (!Number.isFinite(guests) || guests < 1 || guests > stay.capacity) {
    return {
      ok: false as const,
      error: `Guests must be between 1 and ${stay.capacity}`,
    };
  }

  const weekend = isWeekendStay(checkIn, checkOut);
  const nightRate = weekend
    ? stay.weekend_rate_centavos
    : stay.weekday_rate_centavos;
  const stayTotalCentavos = nightRate * nights;

  const catalogAddons = await listActiveAddons(resort.id);
  let requested: { id: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("addonsJson") ?? "[]")) as {
      id?: string;
      quantity?: number;
    }[];
    if (Array.isArray(parsed)) {
      requested = parsed
        .map((row) => ({
          id: String(row.id ?? ""),
          quantity: Math.max(0, Number(row.quantity) || 0),
        }))
        .filter((row) => row.id && row.quantity > 0);
    }
  } catch {
    requested = [];
  }

  const addonLines: BookingAddonLine[] = [];
  for (const req of requested) {
    const item = catalogAddons.find((a) => a.id === req.id);
    if (!item) continue;
    const quantity = Math.min(req.quantity, Math.max(1, item.capacity));
    addonLines.push({
      id: item.id,
      name: item.name,
      quantity,
      amount_centavos: item.weekday_rate_centavos * quantity,
    });
  }
  const addonsTotal = addonLines.reduce((s, l) => s + l.amount_centavos, 0);
  const totalCentavos = stayTotalCentavos + addonsTotal;
  const depositCentavos = Math.max(Math.round(totalCentavos / 2), 1);

  let token: string;
  try {
    const booking = await createGuestHold({
      resortId: resort.id,
      guest_name: String(formData.get("guest_name") ?? ""),
      guest_phone: String(formData.get("guest_phone") ?? ""),
      check_in: checkIn,
      check_out: checkOut,
      guests_count: guests,
      total_amount: centavosToPesos(totalCentavos),
      deposit_amount: centavosToPesos(depositCentavos),
      terms_signature: signature,
      terms_text: resort.terms_and_conditions,
      rateItemId: stay.id,
      unitLabel: stay.name,
      addonSnapshot: JSON.stringify(addonLines),
    });
    token = booking.public_token;
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Could not create hold",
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

function isWeekendStay(checkIn: string, checkOut: string): boolean {
  const start = Date.parse(`${checkIn}T00:00:00+08:00`);
  const end = Date.parse(`${checkOut}T00:00:00+08:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  for (let t = start; t < end; t += 86_400_000) {
    const wd = new Date(t).getUTCDay();
    if (wd === 5 || wd === 6) return true;
  }
  return false;
}
