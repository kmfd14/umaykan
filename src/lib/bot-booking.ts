import {
  createGuestHold,
  listAvailabilityBookings,
} from "@/lib/bookings";
import { nightsBetween } from "@/lib/dates";
import { centavosToPesos, formatPhp } from "@/lib/money";
import {
  effectiveCapacity,
  remainingUnits,
  SERVER_HOLD_STATUSES,
} from "@/lib/stay-availability";
import type { BookingWithMoney, RateItem, Resort } from "@/lib/types";

export type BotBookingDraft = {
  guest_name: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  guests_count: number | null;
  rate_item_id: string;
  unit_label: string;
  nights?: number;
  total_centavos?: number;
  deposit_centavos?: number;
  weekend?: boolean;
};

export type BotBookingQuote = {
  nights: number;
  weekend: boolean;
  night_rate_centavos: number;
  total_centavos: number;
  deposit_centavos: number;
  unit_label: string;
  rate_item_id: string;
};

export type BotSandboxBookingResult = {
  id: string;
  booking_number: string;
  deposit_pesos: number;
  total_pesos: number;
  payment_instructions: string;
};

const CONFIRM_RE = /^(yes|confirm|oo|sige)\b[!?.]*$/i;

const ISO_DATE_RE = /\b(20\d{2}-\d{2}-\d{2})\b/g;

const PHONE_RE =
  /(?:\+?63|0)\s*9\d{2}[\s-]?\d{3}[\s-]?\d{4}\b|\b09\d{9}\b/;

const PAX_RE =
  /\b(\d{1,2})\s*(?:pax|guests?|people|persons?)\b/i;

const NAME_RE =
  /(?:(?:my name is|i am|i'm|ako si|name[:\s]+)\s*)([A-Za-z][A-Za-z .'-]{1,60})/i;

const EMPTY_DRAFT: BotBookingDraft = {
  guest_name: "",
  guest_phone: "",
  check_in: "",
  check_out: "",
  guests_count: null,
  rate_item_id: "",
  unit_label: "",
};

export function emptyBotBookingDraft(): BotBookingDraft {
  return { ...EMPTY_DRAFT };
}

export function isBotBookingConfirm(message: string): boolean {
  return CONFIRM_RE.test(message.trim());
}

export function draftMissingFields(draft: BotBookingDraft): string[] {
  const missing: string[] = [];
  if (!draft.guest_name.trim()) missing.push("guest name");
  if (!draft.guest_phone.trim()) missing.push("phone");
  if (!draft.check_in) missing.push("check-in");
  if (!draft.check_out) missing.push("check-out");
  if (draft.guests_count == null || draft.guests_count < 1) {
    missing.push("guest count");
  }
  if (!draft.rate_item_id) missing.push("stay");
  return missing;
}

export function isBotBookingDraftComplete(draft: BotBookingDraft): boolean {
  return draftMissingFields(draft).length === 0;
}

/** Fri/Sat night in Asia/Manila → weekend rate (same rule as guest book). */
export function isWeekendStay(checkIn: string, checkOut: string): boolean {
  const start = Date.parse(`${checkIn}T00:00:00+08:00`);
  const end = Date.parse(`${checkOut}T00:00:00+08:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  for (let t = start; t < end; t += 86_400_000) {
    const wd = new Date(t).getUTCDay();
    if (wd === 5 || wd === 6) return true;
  }
  return false;
}

function normalizePhPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("63") && digits.length >= 12) {
    return `+${digits.slice(0, 12)}`;
  }
  if (digits.startsWith("0") && digits.length >= 11) {
    return `+63${digits.slice(1, 11)}`;
  }
  if (digits.startsWith("9") && digits.length >= 10) {
    return `+63${digits.slice(0, 10)}`;
  }
  return raw.trim();
}

function matchStayName(
  message: string,
  rates: RateItem[],
): RateItem | null {
  const stays = rates.filter((r) => r.active && r.kind === "stay");
  const lower = message.toLowerCase();
  let best: RateItem | null = null;
  let bestLen = 0;
  for (const stay of stays) {
    const name = stay.name.trim().toLowerCase();
    if (name.length >= 3 && lower.includes(name) && name.length > bestLen) {
      best = stay;
      bestLen = name.length;
    }
  }
  if (best) return best;
  if (/\b(?:villa|whole villa|whole house)\b/i.test(message)) {
    return (
      stays.find((s) => /villa|whole/i.test(s.name)) ?? stays[0] ?? null
    );
  }
  if (stays.length === 1 && /\b(?:book|stay|room)\b/i.test(message)) {
    return stays[0];
  }
  return null;
}

export function mergeBotBookingDraft(
  prev: BotBookingDraft | null | undefined,
  message: string,
  rates: RateItem[],
): BotBookingDraft {
  const next: BotBookingDraft = { ...(prev ?? emptyBotBookingDraft()) };
  const text = message.trim();
  if (!text || isBotBookingConfirm(text)) return next;

  const dates = [...text.matchAll(ISO_DATE_RE)].map((m) => m[1]);
  if (dates.length >= 2) {
    const [a, b] = dates;
    if (a < b) {
      next.check_in = a;
      next.check_out = b;
    } else if (b < a) {
      next.check_in = b;
      next.check_out = a;
    }
  } else if (dates.length === 1) {
    if (!next.check_in) next.check_in = dates[0];
    else if (!next.check_out && dates[0] > next.check_in) {
      next.check_out = dates[0];
    } else if (dates[0] !== next.check_in) {
      // Second single date often means check-out.
      if (dates[0] > next.check_in) next.check_out = dates[0];
    }
  }

  const pax = text.match(PAX_RE);
  if (pax) {
    const n = Number(pax[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 99) next.guests_count = n;
  }

  const phone = text.match(PHONE_RE);
  if (phone) next.guest_phone = normalizePhPhone(phone[0]);

  const nameMatch = text.match(NAME_RE);
  if (nameMatch?.[1]) {
    const name = nameMatch[1].replace(/\s+/g, " ").trim();
    if (name.length >= 2) next.guest_name = name;
  }

  const stay = matchStayName(text, rates);
  if (stay) {
    next.rate_item_id = stay.id;
    next.unit_label = stay.name;
  }

  return next;
}

export function quoteBotStayDraft(
  draft: BotBookingDraft,
  stay: RateItem,
): BotBookingQuote {
  if (!draft.check_in || !draft.check_out || draft.check_out <= draft.check_in) {
    throw Object.assign(new Error("invalid_dates"), { status: 400 });
  }
  const nights = nightsBetween(draft.check_in, draft.check_out);
  const weekend = isWeekendStay(draft.check_in, draft.check_out);
  const nightRate = weekend
    ? stay.weekend_rate_centavos
    : stay.weekday_rate_centavos;
  const total = nightRate * nights;
  const deposit = Math.max(Math.round(total / 2), 1);
  return {
    nights,
    weekend,
    night_rate_centavos: nightRate,
    total_centavos: total,
    deposit_centavos: deposit,
    unit_label: stay.name,
    rate_item_id: stay.id,
  };
}

export async function checkBotDraftAvailability(
  resortId: string,
  draft: BotBookingDraft,
  stay: RateItem,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!draft.check_in || !draft.check_out) {
    return { ok: false, reason: "Dates are missing." };
  }
  if (draft.check_out <= draft.check_in) {
    return { ok: false, reason: "Check-out must be after check-in." };
  }
  const guests = draft.guests_count ?? 0;
  if (guests < 1) {
    return { ok: false, reason: "Guest count is missing." };
  }
  const maxBeds = effectiveCapacity(stay);
  if (guests > maxBeds) {
    return {
      ok: false,
      reason: `${stay.name} sleeps up to ${maxBeds} guests.`,
    };
  }
  const bookings = await listAvailabilityBookings(
    resortId,
    draft.check_in,
    draft.check_out,
    [...SERVER_HOLD_STATUSES],
  );
  const free = remainingUnits(
    stay.id,
    stay.units_count,
    draft.check_in,
    draft.check_out,
    bookings,
  );
  if (free < 1) {
    return {
      ok: false,
      reason: `${stay.name} is fully booked for ${draft.check_in} to ${draft.check_out}. Pick other dates.`,
    };
  }
  return { ok: true };
}

export function formatBotBookingSummary(
  draft: BotBookingDraft,
  quote: BotBookingQuote,
  paymentInstructions: string,
): string {
  const pay = paymentInstructions.trim();
  const lines = [
    "Booking draft:",
    `• Guest: ${draft.guest_name}`,
    `• Phone: ${draft.guest_phone}`,
    `• Stay: ${quote.unit_label}`,
    `• Dates: ${draft.check_in} → ${draft.check_out} (${quote.nights} night${quote.nights === 1 ? "" : "s"}, ${quote.weekend ? "weekend" : "weekday"} rate)`,
    `• Guests: ${draft.guests_count}`,
    `• Total: *${formatPhp(quote.total_centavos)}*`,
    `• Deposit due (50%): *${formatPhp(quote.deposit_centavos)}*`,
  ];
  if (pay) {
    lines.push("", "Deposit steps after confirm:", pay);
  }
  lines.push("", "Reply *YES* to confirm.");
  return lines.join("\n");
}

export function formatCreatedHoldReply(
  booking: BotSandboxBookingResult,
): string {
  const lines = [
    `Hold created. Booking number: *${booking.booking_number}*.`,
    `Status: inquiry. Deposit due: *${formatPhp(booking.deposit_pesos * 100)}*.`,
  ];
  if (booking.payment_instructions.trim()) {
    lines.push("", "Deposit steps:", booking.payment_instructions.trim());
  } else {
    lines.push(
      "",
      "Send the deposit using the owner's published payment instructions. The owner confirms before the stay is reserved.",
    );
  }
  return lines.join("\n");
}

export async function createBotSandboxHold(
  resort: Resort,
  draft: BotBookingDraft,
  rates: RateItem[],
): Promise<BotSandboxBookingResult> {
  const missing = draftMissingFields(draft);
  if (missing.length) {
    throw Object.assign(
      new Error(`Missing: ${missing.join(", ")}`),
      { status: 400 },
    );
  }
  const stay =
    rates.find((r) => r.id === draft.rate_item_id && r.kind === "stay") ??
    null;
  if (!stay || !stay.active) {
    throw Object.assign(new Error("Stay not found"), { status: 400 });
  }
  const avail = await checkBotDraftAvailability(resort.id, draft, stay);
  if (!avail.ok) {
    throw Object.assign(new Error(avail.reason), { status: 409 });
  }
  const quote = quoteBotStayDraft(draft, stay);
  const terms = resort.terms_and_conditions.trim();
  if (!terms) {
    throw Object.assign(new Error("Terms are not published yet"), {
      status: 400,
    });
  }
  const booking = await createGuestHold({
    resortId: resort.id,
    guest_name: draft.guest_name,
    guest_phone: draft.guest_phone,
    check_in: draft.check_in,
    check_out: draft.check_out,
    guests_count: draft.guests_count!,
    total_amount: centavosToPesos(quote.total_centavos),
    deposit_amount: centavosToPesos(quote.deposit_centavos),
    terms_signature: draft.guest_name.trim(),
    terms_text: terms,
    rateItemId: stay.id,
    unitLabel: stay.name,
    stayLines: [{ id: stay.id, quantity: 1 }],
    source: "bot_sandbox",
    notes: "Awaiting owner deposit confirmation (bot sandbox)",
  });
  return toSandboxBookingResult(booking, resort.payment_instructions);
}

export function toSandboxBookingResult(
  booking: BookingWithMoney,
  paymentInstructions: string,
): BotSandboxBookingResult {
  return {
    id: booking.id,
    booking_number: booking.booking_number,
    deposit_pesos: centavosToPesos(booking.deposit_amount_centavos),
    total_pesos: centavosToPesos(booking.total_amount_centavos),
    payment_instructions: paymentInstructions.trim(),
  };
}
