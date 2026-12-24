export const instant = false;

import { connection } from "next/server";
import { BookingBoard } from "@/components/booking-board";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { getResortForOwner } from "@/lib/resorts";

export default async function BoardPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No resort linked</EmptyTitle>
          <EmptyDescription>
            Ask a platform admin to assign a property to this owner account.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const bookings = await listBookings(resort.id);

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      <div>
        <h1 className="font-heading text-4xl text-accent-foreground">
          Reservation board
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Move a stay from Facebook inquiry through check-out. Cards with a
          recorded deposit land in Reserved when payment is confirmed.
        </p>
      </div>
      <BookingBoard bookings={bookings} />
    </div>
  );
}
