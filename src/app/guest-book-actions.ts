"use server";

import { redirect } from "next/navigation";
import { createGuestHold } from "@/lib/bookings";
import { centavosToPesos } from "@/lib/money";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";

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
  if (!resort) return { ok: false as const, error: "Resort not found" };
  if (!resort.terms_and_conditions.trim()) {
    return {
      ok: false as const,
      error: "This resort has not published terms yet",
    };
  }

  const rates = await listActiveRateItems(resort.id);
  const rate = rates[0];
  if (!rate) {
    return { ok: false as const, error: "No active rates to quote" };
  }

  const checkIn = String(formData.get("check_in") ?? "");
  const checkOut = String(formData.get("check_out") ?? "");
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) {
    return { ok: false as const, error: "Check-out must be after check-in" };
  }

  const weekend = isWeekendStay(checkIn, checkOut);
  const nightRate = weekend
    ? centavosToPesos(rate.weekend_rate_centavos)
    : centavosToPesos(rate.weekday_rate_centavos);
  const total = nightRate * nights;
  const deposit = Math.max(Math.round(total * 0.5), 1);

  let token: string;
  try {
    const booking = await createGuestHold({
      resortId: resort.id,
      guest_name: String(formData.get("guest_name") ?? ""),
      guest_phone: String(formData.get("guest_phone") ?? ""),
      check_in: checkIn,
      check_out: checkOut,
      guests_count: Number(formData.get("guests_count") ?? 1),
      total_amount: total,
      deposit_amount: deposit,
      terms_signature: signature,
      terms_text: resort.terms_and_conditions,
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
