import { nanoid } from "nanoid";
import {
  canTransition,
  isBookingStatus,
  type BookingStatus,
} from "@/lib/booking-status";
import { asCalendarDateIso } from "@/lib/dates";
import { sql } from "@/lib/db";
import {
  generateBookingNumber,
  lastNamesMatch,
  normalizeBookingNumber,
} from "@/lib/guest-lookup";
import { pesosToCentavos } from "@/lib/money";
import { listActiveStays } from "@/lib/rates";
import { DEMO_RESORT_ID, ensureSeeded } from "@/lib/seed";
import {
  assertStayInventory,
  SERVER_HOLD_STATUSES,
  type AvailabilityBooking,
} from "@/lib/stay-availability";
import type { Booking, BookingWithMoney, LedgerEntry, Resort } from "@/lib/types";

export type WebhookBookingInput = {
  resortId: string;
  guest_name: string;
  guest_phone?: string;
  guest_facebook_name?: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  unit_label?: string;
  total_amount: number;
  deposit_amount: number;
  payment_confirmed: boolean;
  payment_method?: string;
  notes?: string;
  external_ref?: string;
  rateItemId?: string | null;
};

function asDateString(value: unknown): string {
  return asCalendarDateIso(value);
}

function normalizeBooking(row: Booking): Booking {
  const number = normalizeBookingNumber(row.booking_number || "");
  return {
    ...row,
    booking_number: number.length === 8 ? number : number.padEnd(8, "X").slice(0, 8),
    check_in: asDateString(row.check_in),
    check_out: asDateString(row.check_out),
    status: row.status as BookingStatus,
    rate_item_id: row.rate_item_id ?? null,
    addon_snapshot: row.addon_snapshot?.trim() ? row.addon_snapshot : "[]",
    terms_accepted_at: row.terms_accepted_at
      ? String(row.terms_accepted_at)
      : null,
    terms_signature: row.terms_signature ?? "",
    terms_text_snapshot: row.terms_text_snapshot ?? "",
  };
}

async function paidMap(bookingIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (bookingIds.length === 0) return map;
  const placeholders = bookingIds.map((_, i) => `$${i + 1}`).join(",");
  const rows = await sql<{ booking_id: string; paid: string | number }>(
    `select booking_id, coalesce(sum(amount_centavos),0) as paid
     from ledger_entries
     where status = 'cleared' and booking_id in (${placeholders})
     group by booking_id`,
    bookingIds,
  );
  for (const row of rows) {
    map.set(row.booking_id, Number(row.paid));
  }
  return map;
}

function withMoney(booking: Booking, paid: number): BookingWithMoney {
  return {
    ...booking,
    amount_paid_centavos: paid,
    balance_due_centavos: Math.max(0, booking.total_amount_centavos - paid),
  };
}

export async function getResort(): Promise<Resort> {
  await ensureSeeded();
  const rows = await sql<Resort>("select * from resort where id = $1 limit 1", [
    DEMO_RESORT_ID,
  ]);
  if (!rows[0]) throw new Error("Resort missing after seed");
  const row = rows[0];
  return {
    ...row,
    owner_user_id: row.owner_user_id ?? null,
    slug: row.slug ?? null,
    bot_name: row.bot_name ?? "",
    bot_personality: row.bot_personality ?? "",
    bot_presentation_notes: row.bot_presentation_notes ?? "",
    bot_faq: row.bot_faq ?? "",
    bot_scope_notes: row.bot_scope_notes ?? "",
    bot_markup_bps: Number(row.bot_markup_bps ?? 1000),
    webhook_secret_hash: row.webhook_secret_hash ?? "",
    bot_api_key_hash: row.bot_api_key_hash ?? "",
    active: Boolean(row.active ?? true),
    terms_and_conditions: row.terms_and_conditions ?? "",
    payment_instructions: row.payment_instructions ?? "",
    region_code: row.region_code ?? "",
    region_name: row.region_name ?? "",
    province_code: row.province_code ?? "",
    province_name: row.province_name ?? "",
    city_code: row.city_code ?? "",
    city_name: row.city_name ?? "",
    barangay_code: row.barangay_code ?? "",
    barangay_name: row.barangay_name ?? "",
    street_address: row.street_address ?? "",
  };
}

export async function listBookings(
  resortId: string = DEMO_RESORT_ID,
): Promise<BookingWithMoney[]> {
  await ensureSeeded();
  const rows = await sql<Booking>(
    "select * from bookings where resort_id = $1 order by board_order asc, check_in asc",
    [resortId],
  );
  const bookings = rows.map(normalizeBooking);
  const paid = await paidMap(bookings.map((b) => b.id));
  return bookings.map((b) => withMoney(b, paid.get(b.id) ?? 0));
}

async function hydrateBookingView(
  booking: Booking,
): Promise<{ booking: BookingWithMoney; resort: Resort; ledger: LedgerEntry[] } | null> {
  const resortRows = await sql<Resort>(
    "select * from resort where id = $1 limit 1",
    [booking.resort_id],
  );
  if (!resortRows[0]) return null;
  const ledger = await sql<LedgerEntry>(
    "select * from ledger_entries where booking_id = $1 order by created_at asc",
    [booking.id],
  );
  const paid = ledger
    .filter((e) => e.status === "cleared")
    .reduce((sum, e) => sum + Number(e.amount_centavos), 0);
  return {
    booking: withMoney(booking, paid),
    resort: {
      ...resortRows[0],
      owner_user_id: resortRows[0].owner_user_id ?? null,
      slug: resortRows[0].slug ?? null,
      bot_name: resortRows[0].bot_name ?? "",
      bot_personality: resortRows[0].bot_personality ?? "",
      bot_presentation_notes: resortRows[0].bot_presentation_notes ?? "",
      bot_faq: resortRows[0].bot_faq ?? "",
      bot_scope_notes: resortRows[0].bot_scope_notes ?? "",
      bot_markup_bps: Number(resortRows[0].bot_markup_bps ?? 1000),
      webhook_secret_hash: resortRows[0].webhook_secret_hash ?? "",
      bot_api_key_hash: resortRows[0].bot_api_key_hash ?? "",
      active: Boolean(resortRows[0].active ?? true),
      terms_and_conditions: resortRows[0].terms_and_conditions ?? "",
      payment_instructions: resortRows[0].payment_instructions ?? "",
      region_code: resortRows[0].region_code ?? "",
      region_name: resortRows[0].region_name ?? "",
      province_code: resortRows[0].province_code ?? "",
      province_name: resortRows[0].province_name ?? "",
      city_code: resortRows[0].city_code ?? "",
      city_name: resortRows[0].city_name ?? "",
      barangay_code: resortRows[0].barangay_code ?? "",
      barangay_name: resortRows[0].barangay_name ?? "",
      street_address: resortRows[0].street_address ?? "",
    },
    ledger,
  };
}

export async function getBookingByToken(
  token: string,
): Promise<{ booking: BookingWithMoney; resort: Resort; ledger: LedgerEntry[] } | null> {
  await ensureSeeded();
  const rows = await sql<Booking>(
    "select * from bookings where public_token = $1 limit 1",
    [token],
  );
  if (!rows[0]) return null;
  return hydrateBookingView(normalizeBooking(rows[0]));
}

/** Guest self-serve lookup: booking number + last name → same view as the link. */
export async function findBookingByNumberAndLastName(
  bookingNumber: string,
  lastName: string,
): Promise<{ booking: BookingWithMoney; resort: Resort; ledger: LedgerEntry[] } | null> {
  await ensureSeeded();
  const number = normalizeBookingNumber(bookingNumber);
  if (number.length !== 8 || !lastName.trim()) return null;

  const rows = await sql<Booking>(
    `select * from bookings where upper(booking_number) = $1 limit 1`,
    [number],
  );
  if (!rows[0]) return null;
  const booking = normalizeBooking(rows[0]);
  if (!lastNamesMatch(booking.guest_name, lastName)) return null;
  return hydrateBookingView(booking);
}

export async function getBookingById(id: string): Promise<BookingWithMoney | null> {
  await ensureSeeded();
  const rows = await sql<Booking>("select * from bookings where id = $1 limit 1", [
    id,
  ]);
  if (!rows[0]) return null;
  const booking = normalizeBooking(rows[0]);
  const paid = await paidMap([booking.id]);
  return withMoney(booking, paid.get(booking.id) ?? 0);
}

/** Idempotent Make refs are unique per resort only; never cross-tenant. */
export async function findBookingByExternalRef(
  resortId: string,
  externalRef: string,
): Promise<Booking | null> {
  const rows = await sql<Booking>(
    `select * from bookings
     where resort_id = $1 and external_ref = $2
     limit 1`,
    [resortId, externalRef],
  );
  return rows[0] ? normalizeBooking(rows[0]) : null;
}

export async function listLedger(
  resortId: string = DEMO_RESORT_ID,
): Promise<(LedgerEntry & { guest_name: string; check_in: string })[]> {
  await ensureSeeded();
  const rows = await sql<
    LedgerEntry & { guest_name: string; check_in: string | Date }
  >(
    `select l.*, b.guest_name, b.check_in
     from ledger_entries l
     join bookings b on b.id = l.booking_id
     where b.resort_id = $1
     order by coalesce(l.paid_at, l.created_at) desc`,
    [resortId],
  );
  return rows.map((r) => ({
    ...r,
    amount_centavos: Number(r.amount_centavos),
    check_in: asDateString(r.check_in),
  }));
}

export async function createBookingFromWebhook(
  input: WebhookBookingInput,
): Promise<{ booking: BookingWithMoney; created: boolean }> {
  await ensureSeeded();

  if (!input.payment_confirmed) {
    throw Object.assign(new Error("payment_confirmed must be true"), {
      status: 400,
    });
  }
  if (input.deposit_amount <= 0) {
    throw Object.assign(new Error("deposit_amount must be > 0"), { status: 400 });
  }
  if (input.deposit_amount > input.total_amount) {
    throw Object.assign(new Error("deposit_amount cannot exceed total_amount"), {
      status: 400,
    });
  }
  if (input.check_out <= input.check_in) {
    throw Object.assign(new Error("check_out must be after check_in"), {
      status: 400,
    });
  }

  const externalRef = input.external_ref?.trim() || null;
  if (externalRef) {
    const existing = await findBookingByExternalRef(
      input.resortId,
      externalRef,
    );
    if (existing) {
      const paid = await paidMap([existing.id]);
      return {
        booking: withMoney(existing, paid.get(existing.id) ?? 0),
        created: false,
      };
    }
  }

  const stays = await listActiveStays(input.resortId);
  const rateItemId =
    input.rateItemId?.trim() ||
    stays.find((s) => s.name === (input.unit_label ?? "").trim())?.id ||
    stays[0]?.id ||
    null;
  if (rateItemId) {
    const bookings = await listAvailabilityBookings(
      input.resortId,
      input.check_in,
      input.check_out,
      [...SERVER_HOLD_STATUSES],
    );
    assertStayInventory({
      stays,
      stayLines: [{ id: rateItemId, quantity: 1 }],
      checkIn: input.check_in,
      checkOut: input.check_out,
      bookings,
    });
  }

  const id = `bk_${nanoid(10)}`;
  const token = nanoid(16);
  const bookingNumber = generateBookingNumber();
  const total = pesosToCentavos(input.total_amount);
  const deposit = pesosToCentavos(input.deposit_amount);
  const stayName =
    stays.find((s) => s.id === rateItemId)?.name ??
    input.unit_label ??
    "Whole villa";
  const addonSnapshot = rateItemId
    ? JSON.stringify([
        {
          kind: "stay",
          id: rateItemId,
          name: stayName,
          quantity: 1,
          amount_centavos: total,
        },
      ])
    : "[]";

  await sql(
    `insert into bookings (
      id, resort_id, public_token, booking_number, status, guest_name, guest_phone,
      guest_facebook_name, check_in, check_out, guests_count, unit_label,
      total_amount_centavos, deposit_amount_centavos, notes, source,
      external_ref, board_order, rate_item_id, addon_snapshot
    ) values ($1,$2,$3,$4,'reserved',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'make',$15,$16,$17,$18)`,
    [
      id,
      input.resortId,
      token,
      bookingNumber,
      input.guest_name,
      input.guest_phone ?? "",
      input.guest_facebook_name ?? "",
      input.check_in,
      input.check_out,
      input.guests_count,
      stayName,
      total,
      deposit,
      input.notes ?? "",
      externalRef,
      Date.now() % 100000,
      rateItemId,
      addonSnapshot,
    ],
  );

  await sql(
    `insert into ledger_entries (
      id, booking_id, kind, label, amount_centavos, status, paid_at, method
    ) values ($1,$2,'deposit','Initial deposit',$3,'cleared', now(), $4)`,
    [nanoid(12), id, deposit, input.payment_method ?? "gcash"],
  );

  const booking = (await getBookingById(id))!;
  return { booking, created: true };
}

export async function listAvailabilityBookings(
  resortId: string,
  checkIn: string,
  checkOut: string,
  statuses: readonly string[],
): Promise<AvailabilityBooking[]> {
  if (statuses.length === 0) return [];
  const rows = await sql<{
    id: string;
    check_in: string | Date;
    check_out: string | Date;
    status: string;
    rate_item_id: string | null;
    addon_snapshot: string | null;
  }>(
    `select id, check_in, check_out, status, rate_item_id, addon_snapshot
     from bookings
     where resort_id = $1
       and status = any($2::text[])
       and check_in < $4
       and check_out > $3`,
    [resortId, [...statuses], checkIn, checkOut],
  );
  return rows.map((r) => ({
    id: r.id,
    check_in: asDateString(r.check_in),
    check_out: asDateString(r.check_out),
    status: r.status,
    rate_item_id: r.rate_item_id ?? null,
    addon_snapshot: r.addon_snapshot?.trim() ? r.addon_snapshot : "[]",
  }));
}

export async function createGuestHold(input: {
  resortId: string;
  guest_name: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  total_amount: number;
  deposit_amount: number;
  notes?: string;
  terms_signature: string;
  terms_text: string;
  rateItemId?: string | null;
  unitLabel?: string;
  addonSnapshot?: string;
  stayLines?: { id: string; quantity: number }[];
  /** Defaults to web; sandbox bot uses bot_sandbox. */
  source?: string;
}): Promise<BookingWithMoney> {
  await ensureSeeded();
  if (!input.guest_name.trim()) {
    throw Object.assign(new Error("Guest name is required"), { status: 400 });
  }
  const phoneDigits = input.guest_phone.replace(/\D/g, "");
  if (phoneDigits.length < 7) {
    throw Object.assign(new Error("A mobile number is required"), {
      status: 400,
    });
  }
  if (!Number.isInteger(input.guests_count) || input.guests_count < 1) {
    throw Object.assign(new Error("Guest count must be at least 1"), {
      status: 400,
    });
  }
  const signature = input.terms_signature.trim();
  if (signature.length < 2) {
    throw Object.assign(new Error("Digital signature required"), {
      status: 400,
    });
  }
  if (!input.terms_text.trim()) {
    throw Object.assign(new Error("Terms text required"), { status: 400 });
  }
  if (input.check_out <= input.check_in) {
    throw Object.assign(new Error("Check-out must be after check-in"), {
      status: 400,
    });
  }
  if (input.deposit_amount <= 0 || input.total_amount <= 0) {
    throw Object.assign(new Error("Stay amounts must be greater than 0"), {
      status: 400,
    });
  }
  if (input.deposit_amount > input.total_amount) {
    throw Object.assign(new Error("Deposit cannot exceed the stay total"), {
      status: 400,
    });
  }

  const stays = await listActiveStays(input.resortId);
  const stayLines =
    input.stayLines?.filter((l) => l.id && l.quantity > 0) ??
    (input.rateItemId
      ? [{ id: input.rateItemId, quantity: 1 }]
      : []);
  if (stayLines.length === 0) {
    throw Object.assign(new Error("Choose a room or villa to book"), {
      status: 400,
    });
  }
  const bookings = await listAvailabilityBookings(
    input.resortId,
    input.check_in,
    input.check_out,
    [...SERVER_HOLD_STATUSES],
  );
  assertStayInventory({
    stays,
    stayLines,
    checkIn: input.check_in,
    checkOut: input.check_out,
    bookings,
  });

  const id = `bk_${nanoid(10)}`;
  const token = nanoid(16);
  const bookingNumber = generateBookingNumber();
  const unitLabel = input.unitLabel?.trim() || "Whole villa";
  const addonSnapshot = input.addonSnapshot?.trim() || "[]";
  const primaryRateId = stayLines[0]?.id ?? input.rateItemId ?? null;
  const source = input.source?.trim() || "web";
  await sql(
    `insert into bookings (
      id, resort_id, public_token, booking_number, status, guest_name, guest_phone,
      guest_facebook_name, check_in, check_out, guests_count, unit_label,
      total_amount_centavos, deposit_amount_centavos, notes, source,
      external_ref, board_order, terms_accepted_at, terms_signature, terms_text_snapshot,
      rate_item_id, addon_snapshot
    ) values ($1,$2,$3,$4,'inquiry',$5,$6,'',$7,$8,$9,$10,$11,$12,$13,$14,null,$15,now(),$16,$17,$18,$19)`,
    [
      id,
      input.resortId,
      token,
      bookingNumber,
      input.guest_name.trim(),
      input.guest_phone.trim(),
      input.check_in,
      input.check_out,
      input.guests_count,
      unitLabel,
      pesosToCentavos(input.total_amount),
      pesosToCentavos(input.deposit_amount),
      input.notes?.trim() || "Awaiting owner deposit confirmation",
      source,
      Date.now() % 100000,
      signature,
      input.terms_text.trim(),
      primaryRateId,
      addonSnapshot,
    ],
  );
  return (await getBookingById(id))!;
}

/** Owner marks initial deposit received → reserved + cleared ledger line. */
export async function confirmDepositPayment(
  bookingId: string,
  method = "gcash",
): Promise<BookingWithMoney> {
  await ensureSeeded();
  const current = await getBookingById(bookingId);
  if (!current) {
    throw Object.assign(new Error("Booking not found"), { status: 404 });
  }
  if (current.status !== "inquiry") {
    throw Object.assign(new Error("Only inquiry holds await deposit"), {
      status: 400,
    });
  }
  if (current.deposit_amount_centavos <= 0) {
    throw Object.assign(new Error("No deposit amount set"), { status: 400 });
  }
  if (current.amount_paid_centavos > 0) {
    throw Object.assign(new Error("Deposit already recorded"), { status: 409 });
  }

  await sql(
    `insert into ledger_entries (
      id, booking_id, kind, label, amount_centavos, status, paid_at, method
    ) values ($1,$2,'deposit','Initial deposit',$3,'cleared', now(), $4)`,
    [nanoid(12), bookingId, current.deposit_amount_centavos, method],
  );
  await sql(
    `update bookings set status = 'reserved', updated_at = now(),
      notes = case when notes = 'Awaiting owner deposit confirmation' then '' else notes end
     where id = $1`,
    [bookingId],
  );
  return (await getBookingById(bookingId))!;
}

export async function updateBookingStatus(
  id: string,
  nextStatus: string,
): Promise<BookingWithMoney> {
  await ensureSeeded();
  if (!isBookingStatus(nextStatus)) {
    throw Object.assign(new Error("Invalid status"), { status: 400 });
  }
  const current = await getBookingById(id);
  if (!current) {
    throw Object.assign(new Error("Booking not found"), { status: 404 });
  }
  if (!canTransition(current.status, nextStatus)) {
    throw Object.assign(
      new Error(`Cannot move from ${current.status} to ${nextStatus}`),
      { status: 400 },
    );
  }
  await sql(
    "update bookings set status = $1, updated_at = now() where id = $2",
    [nextStatus, id],
  );
  return (await getBookingById(id))!;
}

export function manilaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Deposit-backed stays still owing money (excludes inquiry quotes and cancelled). */
export function hasCollectibleBalance(booking: BookingWithMoney): boolean {
  return (
    booking.balance_due_centavos > 0 &&
    !["cancelled", "inquiry"].includes(booking.status)
  );
}
