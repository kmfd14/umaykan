export const instant = false;

import { connection } from "next/server";
import { redirect } from "next/navigation";
import { BookingBoard } from "@/components/booking-board";
import { OwnerNav } from "@/components/owner-nav";
import { listBookings } from "@/lib/bookings";
import { requireOwnerPage } from "@/lib/owner-auth";

export default async function BoardPage() {
  await connection();
  if (!(await requireOwnerPage())) redirect("/owner/login");
  const bookings = await listBookings();

  return (
    <div className="min-h-full bg-[color:var(--bahay-mist)]">
      <OwnerNav current="/board" />
      <main className="mx-auto max-w-[1400px] px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl text-[color:var(--bahay-lagoon-deep)]">
          Reservation board
        </h1>
        <p className="mt-2 max-w-2xl text-[color:var(--bahay-ink)]/70">
          Post-it style flow from Facebook inquiry through check-out. Cards with
          a recorded deposit land in Reserved when Make confirms payment.
        </p>
        <div className="mt-8">
          <BookingBoard bookings={bookings} />
        </div>
      </main>
    </div>
  );
}
