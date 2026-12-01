export const BOOKING_STATUSES = [
  "inquiry",
  "reserved",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOARD_COLUMNS: { status: BookingStatus; label: string }[] = [
  { status: "inquiry", label: "Inquiry" },
  { status: "reserved", label: "Reserved" },
  { status: "confirmed", label: "Confirmed" },
  { status: "checked_in", label: "Checked in" },
  { status: "checked_out", label: "Checked out" },
];

const ACTIVE: BookingStatus[] = [
  "inquiry",
  "reserved",
  "confirmed",
  "checked_in",
  "checked_out",
];

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return true;
  if (to === "cancelled") return from !== "cancelled";
  if (from === "cancelled") return false;
  return ACTIVE.includes(to);
}

export function statusLabel(status: BookingStatus): string {
  return (
    BOARD_COLUMNS.find((c) => c.status === status)?.label ??
    (status === "cancelled" ? "Cancelled" : status)
  );
}
