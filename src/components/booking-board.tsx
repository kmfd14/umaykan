"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { actionConfirmDeposit, moveBookingStatus } from "@/app/actions";
import { BOARD_COLUMNS, type BookingStatus } from "@/lib/booking-status";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import type { BookingWithMoney } from "@/lib/types";

const columnTint: Record<string, string> = {
  inquiry: "bg-[#F7F1E0]",
  reserved: "bg-[#E7F3EF]",
  confirmed: "bg-[#E4F0E3]",
  checked_in: "bg-[#DDEFF0]",
  checked_out: "bg-[#F1EEE6]",
};

export function BookingBoard({
  bookings,
}: {
  bookings: BookingWithMoney[];
}) {
  const [pending, startTransition] = useTransition();
  const cancelled = bookings.filter((b) => b.status === "cancelled");

  function onMove(id: string, status: BookingStatus) {
    startTransition(async () => {
      await moveBookingStatus(id, status);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[color:var(--bahay-ink)]/70">
          Drag is click-to-move for Slice 1 — pick the next column on each sticky.
        </p>
        {pending ? (
          <span className="text-xs text-[color:var(--bahay-lagoon)]">Saving…</span>
        ) : null}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {BOARD_COLUMNS.map((column) => {
          const cards = bookings.filter((b) => b.status === column.status);
          return (
            <section
              key={column.status}
              className="min-w-[220px] flex-1 rounded-xl bg-[color:var(--bahay-mist)]/80 p-3"
            >
              <header className="mb-3 flex items-baseline justify-between">
                <h2 className="font-[family-name:var(--font-display)] text-lg text-[color:var(--bahay-lagoon-deep)]">
                  {column.label}
                </h2>
                <span className="text-xs text-[color:var(--bahay-ink)]/50">
                  {cards.length}
                </span>
              </header>
              <div className="space-y-3">
                {cards.map((booking, index) => (
                  <article
                    key={booking.id}
                    className={`sticky-note ${columnTint[column.status] ?? "bg-white"}`}
                    style={{ transform: `rotate(${index % 2 === 0 ? -1.2 : 1.1}deg)` }}
                  >
                    <h3 className="font-semibold text-[color:var(--bahay-ink)]">
                      {booking.guest_name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[0.65rem] tracking-wide text-[color:var(--bahay-ink)]/50">
                      {booking.booking_number}
                    </p>
                    <p className="mt-1 text-sm text-[color:var(--bahay-ink)]/80">
                      {formatStayRange(booking.check_in, booking.check_out)}
                    </p>
                    <p className="mt-1 text-xs text-[color:var(--bahay-ink)]/60">
                      {booking.guests_count} pax · {booking.unit_label}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[color:var(--bahay-lagoon-deep)]">
                      {booking.status === "inquiry"
                        ? `Deposit ${formatPhp(booking.deposit_amount_centavos)}`
                        : `Balance ${formatPhp(booking.balance_due_centavos)}`}
                    </p>
                    {booking.status === "inquiry" &&
                    booking.amount_paid_centavos === 0 ? (
                      <button
                        type="button"
                        className="mt-3 w-full rounded bg-[color:var(--bahay-lagoon)] px-2 py-1.5 text-xs font-medium text-white"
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
                      </button>
                    ) : null}
                    <label className="mt-3 block text-[10px] uppercase tracking-wide text-[color:var(--bahay-ink)]/45">
                      Move to
                      <select
                        className="mt-1 w-full rounded border border-[color:var(--bahay-sand-warm)]/60 bg-white/80 px-2 py-1 text-xs"
                        value={booking.status}
                        onChange={(e) =>
                          onMove(booking.id, e.target.value as BookingStatus)
                        }
                      >
                        {BOARD_COLUMNS.map((opt) => (
                          <option key={opt.status} value={opt.status}>
                            {opt.label}
                          </option>
                        ))}
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </label>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {cancelled.length > 0 ? (
        <section className="rounded-xl border border-dashed border-[color:var(--bahay-danger)]/30 p-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[color:var(--bahay-danger)]">
            Cancelled
          </h2>
          <ul className="flex flex-wrap gap-2 text-sm text-[color:var(--bahay-ink)]/70">
            {cancelled.map((b) => (
              <li key={b.id} className="rounded bg-white px-2 py-1">
                {b.guest_name} · {formatStayRange(b.check_in, b.check_out)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
