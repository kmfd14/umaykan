"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { actionConfirmDeposit, moveBookingStatus } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  BOARD_COLUMNS,
  nextStatuses,
  type BookingStatus,
} from "@/lib/booking-status";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import type { BookingWithMoney } from "@/lib/types";

export function BookingBoard({
  bookings,
}: {
  bookings: BookingWithMoney[];
}) {
  const [pending, startTransition] = useTransition();
  const cancelled = bookings.filter((b) => b.status === "cancelled");

  function onMove(id: string, status: BookingStatus) {
    startTransition(async () => {
      const result = await moveBookingStatus(id, status);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Pick the next column on each card. Deposit confirmation moves an
          inquiry to Reserved.
        </p>
        {pending ? (
          <span className="text-xs text-primary">Saving…</span>
        ) : null}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {BOARD_COLUMNS.map((column) => {
          const cards = bookings.filter((b) => b.status === column.status);
          return (
            <section
              key={column.status}
              className="flex min-w-[240px] flex-1 flex-col gap-3 rounded-3xl bg-muted/60 p-3"
            >
              <header className="flex items-center justify-between px-1">
                <h2 className="font-heading text-lg text-accent-foreground">
                  {column.label}
                </h2>
                <Badge variant="secondary">{cards.length}</Badge>
              </header>
              <div className="flex flex-col gap-3">
                {cards.length === 0 ? (
                  <p className="px-1 text-sm text-muted-foreground">Empty</p>
                ) : (
                  cards.map((booking) => (
                    <Card key={booking.id} className="rounded-2xl">
                      <CardHeader className="gap-1">
                        <CardTitle className="text-base">
                          {booking.guest_name}
                        </CardTitle>
                        <p className="font-mono text-[0.7rem] tracking-wide text-muted-foreground">
                          {booking.booking_number}
                        </p>
                      </CardHeader>
                      <CardContent className="flex flex-col gap-1 text-sm">
                        <p>{formatStayRange(booking.check_in, booking.check_out)}</p>
                        <p className="text-muted-foreground">
                          {booking.guests_count} pax · {booking.unit_label}
                        </p>
                        <p className="font-medium text-accent-foreground">
                          {booking.status === "inquiry"
                            ? `Deposit ${formatPhp(booking.deposit_amount_centavos)}`
                            : `Balance ${formatPhp(booking.balance_due_centavos)}`}
                        </p>
                      </CardContent>
                      <CardFooter className="flex flex-col items-stretch gap-2">
                        {booking.status === "inquiry" &&
                        booking.amount_paid_centavos === 0 ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              startTransition(async () => {
                                const result = await actionConfirmDeposit(
                                  booking.id,
                                );
                                if (!result.ok) toast.error(result.error);
                                else toast.success("Deposit confirmed · reserved");
                              });
                            }}
                          >
                            Confirm deposit received
                          </Button>
                        ) : null}
                        <label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          Move to
                          <select
                            className="mt-1 h-9 w-full rounded-full border border-input bg-background px-3 text-xs"
                            value={booking.status}
                            onChange={(e) =>
                              onMove(booking.id, e.target.value as BookingStatus)
                            }
                          >
                            <option value={booking.status}>
                              {BOARD_COLUMNS.find(
                                (column) => column.status === booking.status,
                              )?.label ?? booking.status}
                            </option>
                            {nextStatuses(booking.status).map((status) => (
                              <option key={status} value={status}>
                                {status === "cancelled"
                                  ? "Cancelled"
                                  : (BOARD_COLUMNS.find(
                                      (column) => column.status === status,
                                    )?.label ?? status)}
                              </option>
                            ))}
                          </select>
                        </label>
                      </CardFooter>
                    </Card>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {cancelled.length > 0 ? (
        <section className="rounded-3xl border border-dashed border-destructive/30 p-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-destructive">
            Cancelled
          </h2>
          <ul className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            {cancelled.map((b) => (
              <li key={b.id} className="rounded-full bg-card px-3 py-1 ring-1 ring-border">
                {b.guest_name} · {formatStayRange(b.check_in, b.check_out)}
              </li>
            ))}
          </ul>
        </section>
      ) : bookings.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No stays on the board</EmptyTitle>
            <EmptyDescription>
              New holds appear in Inquiry after a guest books or Make posts a
              reservation.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
    </div>
  );
}
