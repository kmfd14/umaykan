"use server";

import { refresh } from "next/cache";
import { getBookingByToken } from "@/lib/bookings";
import {
  getReviewEligibility,
  getReviewForBooking,
  submitReview,
} from "@/lib/reviews";

export async function actionSubmitReview(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const rating = Number(formData.get("rating") ?? 0);
  const body = String(formData.get("body") ?? "");
  const result = await getBookingByToken(token);
  if (!result) return { ok: false as const, error: "Booking not found" };

  const existing = await getReviewForBooking(result.booking.id);
  const eligibility = getReviewEligibility({
    status: result.booking.status,
    review: existing,
  });
  if (eligibility !== "open") {
    return { ok: false as const, error: "Review not available" };
  }

  try {
    await submitReview({
      bookingId: result.booking.id,
      resortId: result.booking.resort_id,
      rating,
      body,
      guestDisplayName: result.booking.guest_name,
    });
    refresh();
    return { ok: true as const };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Failed to submit",
    };
  }
}
