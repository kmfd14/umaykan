"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { requireIdentity } from "../../cursor/identity";
import { updateBookingStatus } from "@/lib/bookings";
import { isBookingStatus } from "@/lib/booking-status";

export async function moveBookingStatus(bookingId: string, status: string) {
  const headerList = await headers();
  const request = new Request("http://local/action", {
    headers: headerList,
  });
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return { ok: false as const, error: "unauthorized" };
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
