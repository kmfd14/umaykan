"use server";

import { redirect } from "next/navigation";
import { createGuestHold, manilaToday } from "@/lib/bookings";
import { centavosToPesos } from "@/lib/money";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { quoteStay } from "@/lib/stay-quote";

export async function actionCreateGuestHold(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const accepted = String(formData.get("acceptTerms") ?? "") === "on";
  const signature = String(formData.get("terms_signature") ?? "").trim();
  const rateId = String(formData.get("rate_id") ?? "");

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
  const rate = rates.find((item) => item.id === rateId) ?? null;
  if (!rate) {
    return { ok: false as const, error: "Choose an available rate" };
  }

  const checkIn = String(formData.get("check_in") ?? "");
  const checkOut = String(formData.get("check_out") ?? "");
  const quote = quoteStay({
    checkIn,
    checkOut,
    weekdayCentavos: rate.weekday_rate_centavos,
    weekendCentavos: rate.weekend_rate_centavos,
  });
  if (!quote) {
    return { ok: false as const, error: "Check-out must be after check-in" };
  }
  if (checkIn < manilaToday()) {
    return { ok: false as const, error: "Check-in cannot be in the past" };
  }

  const guestsCount = Number(formData.get("guests_count") ?? 0);
  if (!Number.isInteger(guestsCount) || guestsCount < 1) {
    return { ok: false as const, error: "Enter how many guests are staying" };
  }
  if (guestsCount > rate.capacity) {
    return {
      ok: false as const,
      error: `This rate allows up to ${rate.capacity} guests`,
    };
  }

  const guestPhone = String(formData.get("guest_phone") ?? "");
  if (guestPhone.replace(/\D/g, "").length < 7) {
    return { ok: false as const, error: "Enter a mobile number" };
  }

  let token: string;
  try {
    const booking = await createGuestHold({
      resortId: resort.id,
      guest_name: String(formData.get("guest_name") ?? ""),
      guest_phone: guestPhone,
      check_in: checkIn,
      check_out: checkOut,
      guests_count: guestsCount,
      total_amount: centavosToPesos(quote.total),
      deposit_amount: centavosToPesos(quote.deposit),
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
