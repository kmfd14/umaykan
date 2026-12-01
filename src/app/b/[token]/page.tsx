export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ConfirmationReceipt } from "@/components/confirmation-receipt";
import { ReviewForm } from "@/components/review-form";
import { getBookingByToken } from "@/lib/bookings";
import {
  getReviewEligibility,
  getReviewForBooking,
} from "@/lib/reviews";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const result = await getBookingByToken(token);
  if (!result) notFound();

  const review = await getReviewForBooking(result.booking.id);
  const eligibility = getReviewEligibility({
    status: result.booking.status,
    review,
  });

  return (
    <div className="flex flex-1 flex-col">
      <ConfirmationReceipt booking={result.booking} resort={result.resort} />
      {eligibility === "open" ? (
        <div className="mx-auto w-full max-w-lg px-4 pb-16">
          <ReviewForm token={token} />
        </div>
      ) : null}
      {eligibility === "submitted" && review ? (
        <div className="mx-auto w-full max-w-lg px-4 pb-16">
          <p className="rounded-xl border border-border/70 bg-card p-5 type-body">
            Thanks — you rated this stay {review.rating}/5.
          </p>
        </div>
      ) : null}
    </div>
  );
}
