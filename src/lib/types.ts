import type { BookingStatus } from "@/lib/booking-status";

export type Resort = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  location_label: string;
  facebook_url: string;
  contact_phone: string;
  hero_image_url: string;
  currency: string;
  timezone: string;
  owner_sub: string;
  created_at: string;
};

export type Booking = {
  id: string;
  resort_id: string;
  public_token: string;
  status: BookingStatus;
  guest_name: string;
  guest_phone: string;
  guest_facebook_name: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  unit_label: string;
  total_amount_centavos: number;
  deposit_amount_centavos: number;
  notes: string;
  source: string;
  external_ref: string | null;
  board_order: number;
  created_at: string;
  updated_at: string;
};

export type LedgerEntry = {
  id: string;
  booking_id: string;
  kind: "deposit" | "balance" | "extra" | "refund";
  label: string;
  amount_centavos: number;
  status: "cleared" | "pending";
  paid_at: string | null;
  method: string;
  created_at: string;
};

export type BookingWithMoney = Booking & {
  amount_paid_centavos: number;
  balance_due_centavos: number;
};
