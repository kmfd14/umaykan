export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ConfirmationReceipt } from "@/components/confirmation-receipt";
import { PublicNav } from "@/components/public-nav";
import { ReviewForm } from "@/components/review-form";
import { getBookingByToken } from "@/lib/bookings";
import { getPaymentQr } from "@/lib/media";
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

  const [review, paymentQr] = await Promise.all([
    getReviewForBooking(result.booking.id),
    getPaymentQr(result.booking.resort_id),
  ]);
  const eligibility = getReviewEligibility({
    status: result.booking.status,
    review,
  });
  const awaitingDeposit =
    result.booking.status === "inquiry" &&
    result.booking.amount_paid_centavos === 0;

  return (
    <div className="flex flex-1 flex-col">
      <PublicNav
        links={[
          { href: "/guest", label: "Guest Booking" },
          { href: `/${result.resort.slug ?? ""}`, label: "Resort" },
        ]}
      />
      <ConfirmationReceipt
        booking={result.booking}
        resort={result.resort}
        awaitingDeposit={awaitingDeposit}
        paymentQrId={paymentQr?.id ?? null}
      />
      {eligibility === "open" ? (
        <div className="mx-auto w-full max-w-lg px-4 pb-16">
          <ReviewForm token={token} />
        </div>
      ) : null}
      {eligibility === "submitted" && review ? (
        <div className="mx-auto w-full max-w-lg px-4 pb-16">
          <p className="rounded-xl border border-border/70 bg-card p-5 type-body">
            Thanks. You rated this stay {review.rating}/5.
          </p>
        </div>
      ) : null}
    </div>
  );
}
