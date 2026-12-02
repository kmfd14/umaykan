"use server";

import { redirect } from "next/navigation";
import { findBookingByNumberAndLastName } from "@/lib/bookings";

export async function actionLookupGuestBooking(formData: FormData) {
  const bookingNumber = String(formData.get("booking_number") ?? "");
  const lastName = String(formData.get("last_name") ?? "");

  if (!bookingNumber.trim() || !lastName.trim()) {
    return {
      ok: false as const,
      error: "Enter your 8-character booking number and last name",
    };
  }

  const found = await findBookingByNumberAndLastName(bookingNumber, lastName);
  if (!found) {
    return {
      ok: false as const,
      error: "No booking found for that number and last name",
    };
  }

  redirect(`/b/${found.booking.public_token}`);
}
