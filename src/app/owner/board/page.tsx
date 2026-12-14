export const instant = false;

import { connection } from "next/server";
import { BookingBoard } from "@/components/booking-board";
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
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/board" resortName={resort.name} />
      <main className="landing-band mx-auto max-w-[1400px] px-4 py-8">
        <Reveal>
          <h1 className="font-heading text-4xl text-umay-lagoon-deep">
            Reservation Board
          </h1>
          <p className="mt-2 max-w-2xl text-umay-ink/70">
            Live bookings from Supabase, inquiry through check-out. Cards with a
            recorded deposit land in Reserved when Make confirms payment. Drag
            stickies between columns to update status.
          </p>
        </Reveal>
        <div className="mt-8">
          <BookingBoard bookings={bookings} />
        </div>
      </main>
    </div>
  );
}
