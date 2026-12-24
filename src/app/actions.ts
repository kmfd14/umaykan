"use server";

import { refresh } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import {
  confirmDepositPayment,
  getBookingById,
  updateBookingStatus,
} from "@/lib/bookings";
import { isBookingStatus } from "@/lib/booking-status";
import { ownerOwnsResort } from "@/lib/resorts";

export async function moveBookingStatus(bookingId: string, status: string) {
  const user = await getSessionUser();
  if (!user || user.role !== "owner") {
    return { ok: false as const, error: "unauthorized" };
  }
  const booking = await getBookingById(bookingId);
  if (!booking || !(await ownerOwnsResort(user.id, booking.resort_id))) {
    return { ok: false as const, error: "not_found" };
  }

  if (!isBookingStatus(status)) {
    return { ok: false as const, error: "invalid_status" };
  }
  try {
    await updateBookingStatus(bookingId, status);
    refresh();
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "failed",
    };
  }
}

export async function actionConfirmDeposit(bookingId: string) {
  const user = await getSessionUser();
  if (!user || user.role !== "owner") {
    return { ok: false as const, error: "unauthorized" };
  }
  const booking = await getBookingById(bookingId);
  if (!booking || !(await ownerOwnsResort(user.id, booking.resort_id))) {
    return { ok: false as const, error: "not_found" };
  }
  try {
    await confirmDepositPayment(bookingId);
    refresh();
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "failed",
    };
  }
}
