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
  { status: "checked_in", label: "Checked In" },
  { status: "checked_out", label: "Checked Out" },
];

const NEXT: Record<BookingStatus, BookingStatus[]> = {
  inquiry: ["cancelled"],
  reserved: ["confirmed", "cancelled"],
  confirmed: ["checked_in", "cancelled"],
  checked_in: ["checked_out", "cancelled"],
  checked_out: ["cancelled"],
  cancelled: [],
};

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(value);
}

export function nextStatuses(from: BookingStatus): BookingStatus[] {
  return NEXT[from];
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return true;
  return NEXT[from].includes(to);
}

export function statusLabel(status: BookingStatus): string {
  return (
    BOARD_COLUMNS.find((c) => c.status === status)?.label ??
    (status === "cancelled" ? "Cancelled" : status)
  );
}
