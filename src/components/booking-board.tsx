"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { actionConfirmDeposit, moveBookingStatus } from "@/app/actions";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BOARD_COLUMNS,
  canTransition,
  statusLabel,
  type BookingStatus,
} from "@/lib/booking-status";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { BookingWithMoney } from "@/lib/types";

const columnTint: Record<string, string> = {
  inquiry: "bg-[#F7F1E0]",
  reserved: "bg-[#E7F3EF]",
  confirmed: "bg-[#E4F0E3]",
  checked_in: "bg-[#DDEFF0]",
  checked_out: "bg-[#F1EEE6]",
};

const MOVE_OPTIONS: { status: BookingStatus; label: string }[] = [
  ...BOARD_COLUMNS,
  { status: "cancelled", label: "Cancelled" },
];

type DragState = {
  id: string;
  from: BookingStatus;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  guestName: string;
  bookingNumber: string;
  stayRange: string;
  tint: string;
};

export function BookingBoard({
  bookings,
}: {
  bookings: BookingWithMoney[];
}) {
  const [pending, startTransition] = useTransition();
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = useState<BookingStatus | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const columnRefs = useRef<Partial<Record<BookingStatus, HTMLElement | null>>>(
    {},
  );
  const cancelled = bookings.filter((b) => b.status === "cancelled");

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  const onMove = useCallback(
    (id: string, status: BookingStatus) => {
      const booking = bookings.find((b) => b.id === id);
      if (!booking) return;
      if (booking.status === status) return;
      if (!canTransition(booking.status, status)) {
        toast.error(
          `Cannot move from ${statusLabel(booking.status)} to ${statusLabel(status)}`,
        );
        return;
      }
      startTransition(async () => {
        const result = await moveBookingStatus(id, status);
        if (!result.ok) {
          toast.error(result.error || "Could not move booking");
          return;
        }
        toast.success(`Moved to ${statusLabel(status)}`);
      });
    },
    [bookings],
  );

  const hitTestStatus = useCallback((clientX: number, clientY: number) => {
    for (const column of BOARD_COLUMNS) {
      const el = columnRefs.current[column.status];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (
        clientX >= r.left &&
        clientX <= r.right &&
        clientY >= r.top &&
        clientY <= r.bottom
      ) {
        return column.status;
      }
    }
    const cancelledEl = columnRefs.current.cancelled;
    if (cancelledEl) {
      const r = cancelledEl.getBoundingClientRect();
      if (
        clientX >= r.left &&
        clientX <= r.right &&
        clientY >= r.top &&
        clientY <= r.bottom
      ) {
        return "cancelled" as const;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!drag) return;

    function onPointerMove(e: PointerEvent) {
      const current = dragRef.current;
      if (!current) return;
      const next = {
        ...current,
        x: e.clientX - current.offsetX,
        y: e.clientY - current.offsetY,
      };
      dragRef.current = next;
      setDrag(next);
      setDropTarget(hitTestStatus(e.clientX, e.clientY));
    }

    function onPointerUp(e: PointerEvent) {
      const current = dragRef.current;
      const target = hitTestStatus(e.clientX, e.clientY);
      dragRef.current = null;
      setDrag(null);
      setDropTarget(null);
      if (current && target && target !== current.from) {
        onMove(current.id, target);
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [drag, hitTestStatus, onMove]);

  function beginDrag(
    e: ReactPointerEvent,
    booking: BookingWithMoney,
    from: BookingStatus,
  ) {
    if (pending || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        "button, a, input, textarea, select, [data-slot='select-trigger'], [role='combobox'], [data-no-drag]",
      )
    ) {
      return;
    }
    e.preventDefault();
    const card = (e.currentTarget as HTMLElement).closest(
      "[data-sticky-card]",
    ) as HTMLElement | null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const next: DragState = {
      id: booking.id,
      from,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      guestName: booking.guest_name,
      bookingNumber: booking.booking_number,
      stayRange: formatStayRange(booking.check_in, booking.check_out),
      tint: columnTint[from] ?? "bg-white",
    };
    dragRef.current = next;
    setDrag(next);
    setDropTarget(from);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-umay-ink/70">
          Drag a sticky onto another column to update status. Move To still
          works from the menu.
        </p>
        {pending ? (
          <span className="text-xs text-umay-lagoon">Saving…</span>
        ) : null}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {BOARD_COLUMNS.map((column) => {
          const cards = bookings.filter((b) => b.status === column.status);
          return (
            <section
              key={column.status}
              ref={(el) => {
                columnRefs.current[column.status] = el;
              }}
              data-board-status={column.status}
              className={cn(
                "board-column flex min-h-[22rem] min-w-[240px] flex-1 flex-col rounded-2xl border border-border/70 bg-umay-mist/90 p-3 shadow-sm transition-[outline,background-color]",
              )}
              data-drop-active={dropTarget === column.status}
            >
              <header className="mb-3 flex items-baseline justify-between gap-2 border-b border-border/60 pb-2">
                <h2 className="font-heading text-lg text-umay-lagoon-deep">
                  {column.label}
                </h2>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs tabular-nums text-umay-ink/60 ring-1 ring-border/60">
                  {cards.length}
                </span>
              </header>
              <div className="flex flex-1 flex-col gap-3">
                {cards.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border/70 px-3 py-8 text-center text-xs text-muted-foreground">
                    Drop a sticky here
                  </p>
                ) : null}
                {cards.map((booking, index) => (
                  <StickyCard
                    key={booking.id}
                    booking={booking}
                    tint={columnTint[column.status] ?? "bg-white"}
                    rotate={index % 2 === 0 ? -1.2 : 1.1}
                    lifting={drag?.id === booking.id}
                    pending={pending}
                    onPointerDown={(e) =>
                      beginDrag(e, booking, column.status)
                    }
                    onMove={onMove}
                    onConfirmDeposit={() => {
                      startTransition(async () => {
                        const result = await actionConfirmDeposit(booking.id);
                        if (!result.ok) toast.error(result.error);
                        else toast.success("Deposit confirmed · reserved");
                      });
                    }}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section
        ref={(el) => {
          columnRefs.current.cancelled = el;
        }}
        data-board-status="cancelled"
        className={cn(
          "overflow-hidden rounded-2xl border border-umay-danger/25 bg-card shadow-sm transition-[outline]",
          dropTarget === "cancelled" &&
            "outline outline-2 outline-offset-2 outline-umay-danger/50",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-umay-danger/15 bg-umay-danger/5 px-4 py-3">
          <div>
            <h2 className="font-heading text-lg text-umay-danger">Cancelled</h2>
            <p className="text-xs text-muted-foreground">
              Drop a sticky here to cancel, or use Move To on a card.
            </p>
          </div>
          <span className="rounded-full bg-card px-2.5 py-0.5 text-xs tabular-nums text-umay-danger ring-1 ring-umay-danger/20">
            {cancelled.length}
          </span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Stay</TableHead>
              <TableHead>Pax</TableHead>
              <TableHead>Unit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cancelled.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  No cancelled bookings. Drag a sticky here if you need to
                  cancel one.
                </TableCell>
              </TableRow>
            ) : (
              cancelled.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs tracking-wide">
                    {b.booking_number}
                  </TableCell>
                  <TableCell className="font-medium">{b.guest_name}</TableCell>
                  <TableCell>
                    {formatStayRange(b.check_in, b.check_out)}
                  </TableCell>
                  <TableCell className="tabular-nums">{b.guests_count}</TableCell>
                  <TableCell>{b.unit_label}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      {drag && typeof document !== "undefined"
        ? createPortal(
            <div
              className={cn(
                "sticky-note pointer-events-none fixed z-[100] shadow-2xl ring-2 ring-umay-lagoon/40",
                drag.tint,
              )}
              style={{
                left: drag.x,
                top: drag.y,
                width: drag.width,
                minHeight: drag.height,
                transform: "rotate(-2deg) scale(1.03)",
              }}
            >
              <p className="text-[0.65rem] font-medium tracking-wide text-umay-ink/45 uppercase">
                Moving…
              </p>
              <p className="font-semibold text-umay-ink">{drag.guestName}</p>
              <p className="mt-0.5 font-mono text-[0.65rem] tracking-wide text-umay-ink/50">
                {drag.bookingNumber}
              </p>
              <p className="mt-1 text-sm text-umay-ink/80">{drag.stayRange}</p>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function StickyCard({
  booking,
  tint,
  rotate,
  lifting,
  pending,
  onPointerDown,
  onMove,
  onConfirmDeposit,
}: {
  booking: BookingWithMoney;
  tint: string;
  rotate: number;
  lifting: boolean;
  pending: boolean;
  onPointerDown: (e: ReactPointerEvent) => void;
  onMove: (id: string, status: BookingStatus) => void;
  onConfirmDeposit: () => void;
}) {
  return (
    <article
      data-sticky-card
      className={cn("sticky-note", tint, lifting && "opacity-30")}
      style={{ transform: lifting ? undefined : `rotate(${rotate}deg)` }}
      onPointerDown={onPointerDown}
    >
      <h3 className="font-semibold text-umay-ink">{booking.guest_name}</h3>
      <p className="mt-0.5 font-mono text-[0.65rem] tracking-wide text-umay-ink/50">
        {booking.booking_number}
      </p>
      <p className="mt-1 text-sm text-umay-ink/80">
        {formatStayRange(booking.check_in, booking.check_out)}
      </p>
      <p className="mt-1 text-xs text-umay-ink/60">
        {booking.guests_count} pax · {booking.unit_label}
      </p>
      <p className="mt-2 text-sm font-medium text-umay-lagoon-deep">
        {booking.status === "inquiry"
          ? `Deposit ${formatPhp(booking.deposit_amount_centavos)}`
          : `Balance ${formatPhp(booking.balance_due_centavos)}`}
      </p>
      {booking.status === "inquiry" && booking.amount_paid_centavos === 0 ? (
        <button
          type="button"
          data-no-drag
          className="mt-3 w-full cursor-pointer rounded bg-umay-lagoon px-2 py-1.5 text-xs font-medium text-white"
          onClick={(e) => {
            e.stopPropagation();
            onConfirmDeposit();
          }}
        >
          Confirm deposit received
        </button>
      ) : null}
      <div
        className="mt-3 cursor-auto"
        data-no-drag
        onPointerDown={(e) => e.stopPropagation()}
      >
        <p className="mb-1 text-[10px] font-medium tracking-wide text-umay-ink/45 uppercase">
          Move To
        </p>
        <Select
          value={booking.status}
          disabled={pending}
          onValueChange={(value) => {
            if (!value) return;
            onMove(booking.id, value as BookingStatus);
          }}
        >
          <SelectTrigger
            size="sm"
            className="w-full cursor-pointer capitalize"
            aria-label={`Move ${booking.guest_name}`}
            data-no-drag
          >
            <SelectValue placeholder="Choose status" />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            align="start"
            sideOffset={6}
            collisionPadding={12}
            className="z-[80] min-w-[var(--radix-select-trigger-width)]"
          >
            <SelectGroup>
              {MOVE_OPTIONS.map((opt) => (
                <SelectItem key={opt.status} value={opt.status}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </article>
  );
}
