export const instant = false;

import { connection } from "next/server";
import { BookingBoard } from "@/components/booking-board";
import { MockDashboardPreview } from "@/components/mock-screenshot";
import { OwnerNav } from "@/components/owner-nav";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { getResortForOwner } from "@/lib/resorts";

export default async function BoardPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <div className="p-8">
        <p>No resort linked to this owner yet.</p>
      </div>
    );
  }
  const bookings = await listBookings(resort.id);

  return (
    <div className="min-h-full bg-[color:var(--bahay-mist)]">
      <OwnerNav current="/owner/board" resortName={resort.name} />
      <main className="landing-band mx-auto max-w-[1400px] px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr] lg:items-start">
          <Reveal>
            <h1 className="font-heading text-4xl text-[color:var(--bahay-lagoon-deep)]">
              Reservation board
            </h1>
            <p className="mt-2 max-w-2xl text-[color:var(--bahay-ink)]/70">
              Post-it style flow from Facebook inquiry through check-out. Cards
              with a recorded deposit land in Reserved when Make confirms
              payment.
            </p>
          </Reveal>
          <Reveal variant="right" delayMs={80}>
            <MockDashboardPreview />
          </Reveal>
        </div>
        <div className="mt-8">
          <BookingBoard bookings={bookings} />
        </div>
      </main>
    </div>
  );
}
