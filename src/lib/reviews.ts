import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import type { BookingStatus } from "@/lib/booking-status";
import type { Review } from "@/lib/types";

export function getReviewEligibility(input: {
  status: BookingStatus;
  review: { id: string } | null;
}): "hidden" | "open" | "submitted" {
  if (input.status === "cancelled") return "hidden";
  if (input.review) return "submitted";
  if (input.status === "checked_out") return "open";
  return "hidden";
}

export async function getReviewForBooking(
  bookingId: string,
): Promise<Review | null> {
  const rows = await sql<Review>(
    `select * from reviews where booking_id = $1 limit 1`,
    [bookingId],
  );
  return rows[0] ?? null;
}

export async function listPublishedReviews(resortId: string): Promise<Review[]> {
  return sql<Review>(
    `select * from reviews
     where resort_id = $1 and status = 'published'
     order by created_at desc`,
    [resortId],
  );
}

export async function submitReview(input: {
  bookingId: string;
  resortId: string;
  rating: number;
  body: string;
  guestDisplayName: string;
}): Promise<Review> {
  const existing = await getReviewForBooking(input.bookingId);
  if (existing) {
    throw Object.assign(new Error("review_already_submitted"), { status: 409 });
  }
  if (input.rating < 1 || input.rating > 5) {
    throw Object.assign(new Error("invalid_rating"), { status: 400 });
  }
  const body = input.body.trim();
  if (!body || body.length > 2000) {
    throw Object.assign(new Error("invalid_body"), { status: 400 });
  }
  const id = `rev_${nanoid(10)}`;
  await sql(
    `insert into reviews (
      id, booking_id, resort_id, rating, body, guest_display_name, status
    ) values ($1,$2,$3,$4,$5,$6,'published')`,
    [
      id,
      input.bookingId,
      input.resortId,
      input.rating,
      body,
      input.guestDisplayName,
    ],
  );
  return (await getReviewForBooking(input.bookingId))!;
}
