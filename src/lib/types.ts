import type { BookingStatus } from "@/lib/booking-status";

export type UserRole = "platform_admin" | "owner";

export type User = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
};

export type SiteFact = {
  label: string;
  detail: string;
};

export type SiteAmenity = {
  title: string;
  body: string;
};

export type Resort = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  hero_support: string;
  about_extra: string;
  site_facts: SiteFact[];
  site_amenities: SiteAmenity[];
  location_label: string;
  region_code: string;
  region_name: string;
  province_code: string;
  province_name: string;
  city_code: string;
  city_name: string;
  barangay_code: string;
  barangay_name: string;
  street_address: string;
  facebook_url: string;
  contact_phone: string;
  hero_image_url: string;
  currency: string;
  timezone: string;
  owner_sub: string;
  owner_user_id: string | null;
  slug: string | null;
  bot_name: string;
  bot_personality: string;
  bot_presentation_notes: string;
  bot_faq: string;
  bot_scope_notes: string;
  bot_markup_bps: number;
  webhook_secret_hash: string;
  bot_api_key_hash: string;
  active: boolean;
  terms_and_conditions: string;
  payment_instructions: string;
  created_at: string;
};

export type BotKnowledgeStatus =
  | "stored"
  | "indexing"
  | "ready"
  | "failed";

export type BotKnowledgeFile = {
  id: string;
  resort_id: string;
  filename: string;
  content_type: string;
  byte_size: number;
  status: BotKnowledgeStatus;
  created_at: string;
};

/** Resort fields safe to send to the browser. Hashes and owner ids stay on the server. */
export type PublicResort = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  location_label: string;
  facebook_url: string;
  contact_phone: string;
  hero_image_url: string;
  slug: string | null;
  terms_and_conditions: string;
  payment_instructions: string;
};

export type Booking = {
  id: string;
  resort_id: string;
  public_token: string;
  booking_number: string;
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
  terms_accepted_at: string | null;
  terms_signature: string;
  terms_text_snapshot: string;
  rate_item_id: string | null;
  addon_snapshot: string;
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

export type RateKind = "stay" | "addon";
export type RateUnitType = "villa" | "room" | "other" | "";

export type RateItem = {
  id: string;
  resort_id: string;
  name: string;
  description: string;
  capacity: number;
  area_sqm: number;
  units_count: number;
  /** Guests beyond base capacity allowed when extra bed add-on is booked. */
  extra_pax_max: number;
  /** Per-night fee per extra guest (in addition to the extra-bed add-on). */
  extra_pax_fee_centavos: number;
  /** Required add-on rate_item id when booking extra pax; null if none. */
  extra_bed_addon_id: string | null;
  weekday_rate_centavos: number;
  weekend_rate_centavos: number;
  active: boolean;
  sort_order: number;
  kind: RateKind;
  unit_type: RateUnitType;
  /** Soft-deleted when set; excluded from guest and owner catalogs. */
  deleted_at: string | null;
};

/** Snapshot line on a booking (stay or add-on). Legacy rows omit `kind` (treat as addon). */
export type BookingLine = {
  kind?: "stay" | "addon";
  id: string;
  name: string;
  quantity: number;
  amount_centavos: number;
};

export type BookingAddonLine = BookingLine;

export type MediaAsset = {
  id: string;
  resort_id: string;
  section: "hero" | "room" | "facility" | "other" | "bir_seal" | "payment_qr";
  title: string;
  caption: string;
  content_type: string;
  byte_size: number;
  sort_order: number;
  created_at: string;
  rate_item_id: string | null;
};

export type Review = {
  id: string;
  booking_id: string;
  resort_id: string;
  rating: number;
  body: string;
  guest_display_name: string;
  status: string;
  created_at: string;
};
