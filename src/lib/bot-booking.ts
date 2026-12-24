import {
  createGuestHold,
  listAvailabilityBookings,
} from "@/lib/bookings";
import { manilaTodayIso, nightsBetween } from "@/lib/dates";
import { centavosToPesos, formatPhp } from "@/lib/money";
import {
  effectiveCapacity,
  planExtraPax,
  remainingUnits,
  SERVER_HOLD_STATUSES,
} from "@/lib/stay-availability";
import { isWeekendNight, quoteStay } from "@/lib/stay-quote";
import type { BookingLine, BookingWithMoney, RateItem, Resort } from "@/lib/types";

/** Chat language for this conversation — resets when the chat is cleared. */
export type BotPreferredLanguage = "en" | "fil";

export type BotStayLine = { id: string; quantity: number };

export type BotBookingDraft = {
  guest_name: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  guests_count: number | null;
  rate_item_id: string;
  unit_label: string;
  /** One or more stays (Whole villa + A Villa). Empty → use rate_item_id. */
  stay_lines: BotStayLine[];
  /** Guest already agreed to share booking PII this chat — do not re-ask. */
  privacy_confirmed: boolean;
  /** Guest accepted house terms after the draft summary — required before hold. */
  terms_confirmed: boolean;
  /** English or Filipino for this chat — null until the guest chooses. */
  preferred_language: BotPreferredLanguage | null;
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
  public_token: string;
  confirmation_url: string;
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

/** True when the last assistant turn asked for party size. */
export function lastAssistantAskedGuestCount(
  transcript: BotChatTurn[] = [],
): boolean {
  const last = [...transcript].reverse().find((m) => m.role === "assistant");
  if (!last) return false;
  return /how many guests|guest count|number of guests|\bpax\b|which of these would you like/i.test(
    last.content,
  );
}

/** Party size from guest wording — ignores capacity copy like "up to 16 pax". */
export function extractPartySize(
  message: string,
  transcript: BotChatTurn[] = [],
): number | null {
  const text = message.trim();
  // Guests often reply with just "4" after we ask for headcount.
  if (/^\d{1,2}$/.test(text)) {
    const n = Number(text);
    if (!Number.isFinite(n) || n < 1 || n > 99) return null;
    if (transcript.length === 0 || lastAssistantAskedGuestCount(transcript)) {
      return n;
    }
    return null;
  }
  const cleaned = text
    .replace(
      /\b(?:up\s+to|max(?:imum)?|hard\s+max|sleeps?(?:\s+up\s+to)?)\s+\d{1,2}\s*(?:pax|guests?|people|persons?)\b/gi,
      " ",
    )
    .replace(/\(\s*up\s+to\s+\d{1,2}\s*pax\s*\)/gi, " ");
  const pax = cleaned.match(PAX_RE);
  if (!pax) return null;
  const n = Number(pax[1]);
  if (!Number.isFinite(n) || n < 1 || n > 99) return null;
  return n;
}

const NAME_RE =
  /(?:(?:my name is|i am|i'm|ako si|guest\s*name|full\s*name|name)\s*[:\-]\s*|\b(?:my name is|i am|i'm|ako si)\s+)([A-Za-z][A-Za-z .'-]{1,60})/i;

const MONTH_NAME_RE =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

const EMPTY_DRAFT: BotBookingDraft = {
  guest_name: "",
  guest_phone: "",
  check_in: "",
  check_out: "",
  guests_count: null,
  rate_item_id: "",
  unit_label: "",
  stay_lines: [],
  privacy_confirmed: false,
  terms_confirmed: false,
  preferred_language: null,
};

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const PRIVACY_TOPIC_RE =
  /privacy|personal\s*data|data\s*privacy|willing(?:ly)?\s+(?:to\s+)?(?:provide|share|give).{0,40}\bdata\b|collect(?:ing)?\s+(?:your\s+)?(?:personal\s+)?data|consent.{0,40}\bdata\b|agree to share your (?:name|phone|stay)|share your name, phone/i;

const PRIVACY_AFFIRM_RE =
  /\b(?:yes|oo|sige|agree|i agree|willing|ok|okay|sige po|oo po)\b/i;

const SHORT_AFFIRM_RE = /^(yes|oo|sige|agree|i agree|ok|okay|sige po|oo po)\b[!?.]*$/i;

export function emptyBotBookingDraft(): BotBookingDraft {
  return { ...EMPTY_DRAFT, stay_lines: [] };
}

export function isBotBookingConfirm(message: string): boolean {
  return CONFIRM_RE.test(message.trim());
}

const CANCEL_RE =
  /^(cancel|nevermind|never mind|stop|huwag|ayoko|no thanks|no thank you)\b[!?.]*$/i;

export function isBotBookingCancel(message: string): boolean {
  return CANCEL_RE.test(message.trim());
}

export function resortTermsUrl(resort: Pick<Resort, "slug">): string {
  const origin = botAppOrigin();
  const slug = resort.slug?.trim();
  return slug ? `${origin}/${slug}/terms` : `${origin}/terms`;
}

/** Last assistant turn was the official draft summary asking for YES. */
export function lastAssistantAskedBookingConfirm(
  transcript: BotChatTurn[],
): boolean {
  const last = [...transcript].reverse().find((m) => m.role === "assistant");
  if (!last) return false;
  return (
    /booking draft:/i.test(last.content) ||
    /reply\s+\*?yes\*? to confirm(?:\s*\(this accepts the terms\))?\.?/i.test(
      last.content,
    )
  );
}

/** Last assistant turn was the standalone terms-accept prompt (not the draft). */
export function lastAssistantAskedTermsAccept(
  transcript: BotChatTurn[],
): boolean {
  const last = [...transcript].reverse().find((m) => m.role === "assistant");
  if (!last) return false;
  if (/booking draft:/i.test(last.content)) return false;
  return /reply\s+\*?yes\*? if you accept them|before i create your booking hold/i.test(
    last.content,
  );
}

export function botAppOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "")}`;
  return "http://127.0.0.1:3457";
}

/** Resolve stay lines from draft (multi-stay or single rate_item_id). */
export function resolveDraftStayLines(
  draft: BotBookingDraft,
  rates: RateItem[],
): { stay: RateItem; quantity: number }[] {
  const raw =
    draft.stay_lines?.length > 0
      ? draft.stay_lines
      : draft.rate_item_id
        ? [{ id: draft.rate_item_id, quantity: 1 }]
        : [];
  const out: { stay: RateItem; quantity: number }[] = [];
  for (const line of raw) {
    const stay = rates.find(
      (r) => r.id === line.id && r.kind === "stay" && r.active,
    );
    if (!stay) continue;
    const quantity = Math.max(1, line.quantity || 1);
    out.push({ stay, quantity });
  }
  return out;
}

export function draftMaxBeds(
  draft: BotBookingDraft,
  rates: RateItem[],
): number {
  return resolveDraftStayLines(draft, rates).reduce(
    (sum, row) => sum + effectiveCapacity(row.stay) * row.quantity,
    0,
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Parse a single "December 20, 2026" / "Dec 20 2026" into ISO (Manila year default). */
export function parseLooseSingleDate(message: string): string | null {
  const re = new RegExp(
    `\\b(${MONTH_NAME_RE})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(20\\d{2}))?\\b`,
    "i",
  );
  const m = message.match(re);
  if (!m) return null;
  const month = MONTH_INDEX[m[1].toLowerCase()];
  const day = Number(m[2]);
  const year = m[3] ? Number(m[3]) : Number(manilaTodayIso().slice(0, 4));
  if (!month || day < 1 || day > 31) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Parse "December 20 to 21" / "Dec 20-21, 2026" into ISO dates (Manila). */
export function parseLooseStayDates(
  message: string,
): { check_in: string; check_out: string } | null {
  const re =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(20\d{2}))?\s*(?:to|-|–|until)\s*(?:(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(20\d{2}))?\b/i;
  const m = message.match(re);
  if (!m) return null;
  const month1 = MONTH_INDEX[m[1].toLowerCase()];
  const day1 = Number(m[2]);
  const year1 = m[3] ? Number(m[3]) : Number(manilaTodayIso().slice(0, 4));
  const month2 = m[4]
    ? MONTH_INDEX[m[4].toLowerCase()]
    : month1;
  const day2 = Number(m[5]);
  let year2 = m[6] ? Number(m[6]) : year1;
  if (!month1 || !month2 || day1 < 1 || day1 > 31 || day2 < 1 || day2 > 31) {
    return null;
  }
  if (!m[4] && day2 < day1) {
    // "Dec 30 to 2" → checkout next month
    const nextMonth = month1 === 12 ? 1 : month1 + 1;
    const nextYear = month1 === 12 ? year1 + 1 : year1;
    return {
      check_in: `${year1}-${pad2(month1)}-${pad2(day1)}`,
      check_out: `${nextYear}-${pad2(nextMonth)}-${pad2(day2)}`,
    };
  }
  if (month2 < month1 && !m[6]) year2 = year1 + 1;
  const check_in = `${year1}-${pad2(month1)}-${pad2(day1)}`;
  const check_out = `${year2}-${pad2(month2)}-${pad2(day2)}`;
  if (check_out <= check_in) return null;
  return { check_in, check_out };
}

function stayNameAliases(name: string): string[] {
  const n = name.trim().toLowerCase();
  const aliases = new Set<string>([n]);
  const asVilla = n.match(/^([a-z0-9]+)\s+villa$/i);
  if (asVilla) aliases.add(`villa ${asVilla[1]}`);
  const villaAs = n.match(/^villa\s+([a-z0-9]+)$/i);
  if (villaAs) aliases.add(`${villaAs[1]} villa`);
  if (/whole/.test(n)) {
    aliases.add("whole villa");
    aliases.add("whole house");
  }
  return [...aliases].filter((a) => a.length >= 3);
}

function matchAllStayNames(message: string, rates: RateItem[]): RateItem[] {
  const stays = rates.filter((r) => r.active && r.kind === "stay");
  const lower = message.toLowerCase();
  const found: RateItem[] = [];
  const sorted = [...stays].sort(
    (a, b) => b.name.trim().length - a.name.trim().length,
  );
  let hay = lower;
  for (const stay of sorted) {
    const aliases = stayNameAliases(stay.name).sort((a, b) => b.length - a.length);
    let hit: string | null = null;
    for (const alias of aliases) {
      if (hay.includes(alias)) {
        hit = alias;
        break;
      }
    }
    if (!hit) continue;
    found.push(stay);
    hay = hay.replace(hit, " ");
  }
  if (found.length) return found;
  if (/\bwhole\s+(?:villa|house)\b/i.test(message)) {
    const whole =
      stays.find((s) => /whole/i.test(s.name)) ??
      stays.find((s) => /villa/i.test(s.name));
    if (whole) return [whole];
  }
  return [];
}

const NAME_STOP =
  /\b(like|from|to|for|with|book|booking|stay|room|villa|house|please|want|need|check|in|out|guest|guests|pax|mobile|number|phone|date|dates|and|the|a|an|my|i|i'd|im|i'm|we|our)\b/i;

/** Amenity / marketing phrases that must never become guest names. */
const NAME_AMENITY_STOP =
  /\b(grill|ready|yard|pool|kitchen|charcoal|outdoor|private|sink|table|bedroom|living|lobby|parking|wifi|bathroom|garden|view|mattress|amenity|amenities|facility|facilities|whole|house|villa|room|extra|addon|barkada|cul-?de-?sac|quiet|nights?)\b/i;

/** Chat/language openers that must never become guest names (e.g. "hello english"). */
const NAME_CHAT_STOP =
  /\b(hello|hi|hey|yo|good\s*morning|good\s*afternoon|good\s*evening|thanks|thank|english|filipino|tagalog|taglish|language|wika)\b/i;

function looksLikePersonName(value: string): boolean {
  const name = value.replace(/\s+/g, " ").trim().replace(/[.,;:]+$/g, "");
  if (name.length < 3) return false;
  if (!/^[A-Za-z][A-Za-z .'-]{1,60}$/.test(name)) return false;
  const words = name.split(/\s+/);
  if (words.length < 2 || words.length > 5) return false;
  if (NAME_STOP.test(name)) return false;
  if (NAME_AMENITY_STOP.test(name)) return false;
  if (NAME_CHAT_STOP.test(name)) return false;
  if (/^(yes|no|ok|okay|sige|oo|english|filipino|tagalog)$/i.test(name)) {
    return false;
  }
  // Hyphenated amenity tokens like "grill-ready" are not person names.
  if (words.some((w) => w.includes("-"))) return false;
  return true;
}

/** True when this user turn is only a greeting / language pick, not a name dump. */
function isChatMetaMessage(message: string): boolean {
  const text = message.replace(/\s+/g, " ").trim();
  if (!text) return true;
  if (PHONE_RE.test(text) || ISO_DATE_RE.test(text) || parseLooseStayDates(text)) {
    ISO_DATE_RE.lastIndex = 0;
    return false;
  }
  if (/^(hello|hi|hey|yo)[!?.]*$/i.test(text)) return true;
  if (/^(english|filipino|tagalog|taglish|en|fil|tl)\b[!?.]*$/i.test(text)) {
    return true;
  }
  if (/^(hello|hi|hey)\s+(english|filipino|tagalog|taglish)\b[!?.]*$/i.test(text)) {
    return true;
  }
  return false;
}

/** Pull a person name from free-form text (comma lists, no "Name:" label). */
export function extractGuestName(message: string): string | null {
  const text = message.trim();
  if (!text || isChatMetaMessage(text)) return null;
  const labeled = text.match(NAME_RE);
  if (labeled?.[1]) {
    const name = labeled[1]
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.,;:]+$/g, "");
    if (looksLikePersonName(name)) return name;
  }

  let cleaned = text;
  cleaned = cleaned.replace(PHONE_RE, " ");
  cleaned = cleaned.replace(ISO_DATE_RE, " ");
  // Strip loose month ranges like "December 20-21"
  cleaned = cleaned.replace(
    /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*(?:to|-|–|until)\s*(?:\w+\s+)?\d{1,2}(?:st|nd|rd|th)?)?(?:\s*,?\s*20\d{2})?/gi,
    " ",
  );
  cleaned = cleaned.replace(
    /\b\d{1,2}\s*(?:pax|guests?|people|persons?)\b/gi,
    " ",
  );
  cleaned = cleaned.replace(
    /\b(?:whole\s+villa|whole\s+house|villa\s+[a-z0-9]+|[a-z0-9]+\s+villa)\b/gi,
    " ",
  );

  const parts = cleaned
    .split(/[,|/]+/)
    .map((p) => p.replace(/\s+/g, " ").trim().replace(/[.,;:]+$/g, ""))
    .filter(Boolean);

  for (const part of parts) {
    if (!looksLikePersonName(part)) continue;
    return part;
  }
  return null;
}

/**
 * Pull labeled summary lines (Guest Name:, Check-in:, Stay:, …) from prior turns.
 * LLM summaries often have the fields even when the structured draft lagged behind.
 */
function applyLabeledSummaryFields(
  draft: BotBookingDraft,
  blob: string,
  rates: RateItem[],
): void {
  if (!draft.guest_name.trim()) {
    const m = blob.match(
      /(?:guest\s*name|full\s*name|\bname)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{1,60})/i,
    );
    if (m?.[1]) {
      const name = m[1].replace(/\s+/g, " ").trim().replace(/[.,;:]+$/g, "");
      if (looksLikePersonName(name)) draft.guest_name = name;
    }
  }
  if (!draft.guest_phone.trim()) {
    const m = blob.match(
      /(?:phone|mobile|contact)\s*[:\-]\s*((?:\+?63|0)\s*9\d{2}[\s-]?\d{3}[\s-]?\d{4}|09\d{9})/i,
    );
    if (m?.[1]) draft.guest_phone = normalizePhPhone(m[1]);
  }
  if (!draft.check_in) {
    const m = blob.match(/check[\s-]*in\s*[:\-]\s*([^\n•]+)/i);
    if (m?.[1]) {
      const iso = m[1].match(ISO_DATE_RE)?.[1] ?? parseLooseSingleDate(m[1]);
      if (iso) draft.check_in = iso;
    }
  }
  if (!draft.check_out) {
    const m = blob.match(/check[\s-]*out\s*[:\-]\s*([^\n•]+)/i);
    if (m?.[1]) {
      const iso = m[1].match(ISO_DATE_RE)?.[1] ?? parseLooseSingleDate(m[1]);
      if (iso) draft.check_out = iso;
    }
  }
  if (draft.guests_count == null) {
    // Only labeled draft fields — not free "16 guests" inside capacity offers.
    const m = blob.match(/(?:total\s*)?guests?\s*[:\-]\s*(\d{1,2})\b/i);
    const n = Number(m?.[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 99) draft.guests_count = n;
  }
  if (!draft.rate_item_id && !(draft.stay_lines?.length > 0)) {
    // Only "Stay: …" draft lines — not the published-stays menu.
    const m = blob.match(/^\s*(?:[•*-]\s*)?stay\s*[:\-]\s*([^\n•]+)/im);
    if (m?.[1]) {
      const matched = matchAllStayNames(m[1], rates);
      if (matched.length) {
        draft.stay_lines = matched.map((s) => ({ id: s.id, quantity: 1 }));
        syncPrimaryStay(draft, rates);
      }
    }
  }
}

/**
 * When the guest omits stay/name in a short reply, recover from earlier turns
 * (assistant summaries often already named the rooms).
 */
export function enrichDraftFromTranscript(
  draft: BotBookingDraft,
  transcript: BotChatTurn[],
  rates: RateItem[],
): BotBookingDraft {
  const next: BotBookingDraft = {
    ...draft,
    stay_lines: [...(draft.stay_lines ?? [])],
  };
  const recent = transcript.slice(-12);
  const blob = recent.map((t) => t.content).join("\n");
  // Names/phones come from guest turns — assistant copy often has amenity phrases.
  const userBlob = recent
    .filter((t) => t.role === "user")
    .map((t) => t.content)
    .join("\n");

  // Labeled draft fields may come from assistant summaries; free-form guesses
  // (pax / stay names) must come from the guest — never from capacity menus.
  applyLabeledSummaryFields(next, blob, rates);

  if (next.guest_name.trim() && !looksLikePersonName(next.guest_name)) {
    next.guest_name = "";
  }
  if (!next.guest_name.trim()) {
    // Newest user turns first; skip hello / English-only openers.
    const userTurns = [...recent].reverse().filter((t) => t.role === "user");
    for (const turn of userTurns) {
      if (isChatMetaMessage(turn.content)) continue;
      const fromTurn = extractGuestName(turn.content);
      if (fromTurn) {
        next.guest_name = fromTurn;
        break;
      }
    }
    if (!next.guest_name.trim()) {
      const fromTranscript = extractGuestName(userBlob);
      if (fromTranscript) next.guest_name = fromTranscript;
    }
  }
  if (!next.guest_phone.trim()) {
    const phone = userBlob.match(PHONE_RE);
    if (phone) next.guest_phone = normalizePhPhone(phone[0]);
  }
  if (!next.check_in || !next.check_out) {
    const loose =
      parseLooseStayDates(userBlob) ?? parseLooseStayDates(blob);
    if (loose) {
      if (!next.check_in) next.check_in = loose.check_in;
      if (!next.check_out) next.check_out = loose.check_out;
    }
  }
  if (next.guests_count == null) {
    const latestUser = [...recent].reverse().find((t) => t.role === "user");
    const fromLatest = latestUser
      ? extractPartySize(latestUser.content, recent)
      : null;
    const n = fromLatest ?? extractPartySize(userBlob, recent);
    if (n != null) next.guests_count = n;
  }
  if (!next.rate_item_id && !(next.stay_lines?.length > 0)) {
    const matched = matchAllStayNames(userBlob, rates);
    if (matched.length) {
      next.stay_lines = matched.map((s) => ({ id: s.id, quantity: 1 }));
      syncPrimaryStay(next, rates);
    }
  }
  return next;
}

/**
 * True when the guest is supplying identity / packed booking fields, or
 * proposing stay dates (so inventory is checked locally — not by the LLM).
 */
export function messageLooksLikeBookingDetails(
  message: string,
  transcript: BotChatTurn[] = [],
): boolean {
  const text = message.trim();
  if (!text || isBotBookingConfirm(text)) return false;
  if (PHONE_RE.test(text)) return true;
  if (extractGuestName(text)) return true;
  if (extractPartySize(text, transcript) != null) return true;
  // Date proposals: "How about Dec 23-25?" / ISO pairs — must hit live remaining.
  if (parseLooseStayDates(text)) return true;
  const isoDates = [...text.matchAll(ISO_DATE_RE)].map((m) => m[1]);
  ISO_DATE_RE.lastIndex = 0;
  if (isoDates.length >= 2) return true;
  // Comma-packed dumps: "Juan, 09…, Dec 20-21"
  if (/,/.test(text) && (PHONE_RE.test(text) || parseLooseStayDates(text))) {
    return true;
  }
  return false;
}

function syncPrimaryStay(draft: BotBookingDraft, rates: RateItem[]): void {
  const lines = resolveDraftStayLines(draft, rates);
  if (!lines.length) return;
  draft.rate_item_id = lines[0].stay.id;
  draft.unit_label = lines.map((l) => l.stay.name).join(" + ");
  draft.stay_lines = lines.map((l) => ({
    id: l.stay.id,
    quantity: l.quantity,
  }));
}

export type BotChatTurn = { role: "user" | "assistant"; content: string };

/** True when this user message should lock privacy consent for the chat. */
export function messageConfirmsPrivacy(
  message: string,
  transcript: BotChatTurn[] = [],
): boolean {
  const text = message.trim();
  if (!text) return false;
  if (PRIVACY_TOPIC_RE.test(text) && PRIVACY_AFFIRM_RE.test(text)) {
    return true;
  }
  if (!SHORT_AFFIRM_RE.test(text)) return false;
  const lastAssistant = [...transcript]
    .reverse()
    .find((m) => m.role === "assistant");
  return Boolean(
    lastAssistant && PRIVACY_TOPIC_RE.test(lastAssistant.content),
  );
}

/** Sticky flag: once true, stays true for this draft/session. */
export function applyBotPrivacyConsent(
  draft: BotBookingDraft,
  message: string,
  transcript: BotChatTurn[] = [],
): BotBookingDraft {
  if (draft.privacy_confirmed) return draft;
  if (!messageConfirmsPrivacy(message, transcript)) return draft;
  return { ...draft, privacy_confirmed: true };
}

const LANGUAGE_ASK_RE =
  /\b(?:english|filipino|tagalog|taglish|language|wika|mag-?(?:filipino|tagalog|english))\b/i;

/** Detect English / Filipino preference from this message (or short reply after a language ask). */
export function detectPreferredLanguage(
  message: string,
  transcript: BotChatTurn[] = [],
): BotPreferredLanguage | null {
  const text = message.trim();
  if (!text) return null;

  const lower = text.toLowerCase();
  const hasEn = /\benglish\b/.test(lower);
  const hasFil = /\b(?:filipino|tagalog|taglish)\b/.test(lower);

  if (hasEn && !hasFil) return "en";
  if (hasFil && !hasEn) return "fil";

  if (/^(english|en)\b[!?.]*$/i.test(text)) return "en";
  if (/^(filipino|tagalog|taglish|fil|tl)\b[!?.]*$/i.test(text)) return "fil";

  const lastAssistant = [...transcript]
    .reverse()
    .find((m) => m.role === "assistant");
  if (lastAssistant && LANGUAGE_ASK_RE.test(lastAssistant.content)) {
    if (/^(english|en)\b[!?.]*$/i.test(text)) return "en";
    if (/^(filipino|tagalog|taglish|fil|tl)\b[!?.]*$/i.test(text)) {
      return "fil";
    }
  }
  return null;
}

/** Set or switch language when the guest clearly chooses; sticky until Clear. */
export function applyBotLanguagePreference(
  draft: BotBookingDraft,
  message: string,
  transcript: BotChatTurn[] = [],
): BotBookingDraft {
  const detected = detectPreferredLanguage(message, transcript);
  if (!detected || draft.preferred_language === detected) return draft;
  return { ...draft, preferred_language: detected };
}

/** After a hold, keep session flags; clear booking fields for the next inquiry. */
export function clearBotBookingFields(draft: BotBookingDraft): BotBookingDraft {
  return {
    ...emptyBotBookingDraft(),
    privacy_confirmed: draft.privacy_confirmed,
    preferred_language: draft.preferred_language,
    // terms_confirmed resets — each hold needs a fresh accept.
  };
}

const TERMS_AFFIRM_RE =
  /\b(?:yes|oo|sige|agree|i agree|accept|ok|okay)\b/i;

/** Sticky: once true for this booking attempt, stays true until hold/clear. */
export function applyBotTermsConsent(
  draft: BotBookingDraft,
  message: string,
  transcript: BotChatTurn[] = [],
): BotBookingDraft {
  if (draft.terms_confirmed) return draft;
  const text = message.trim();
  if (!text) return draft;
  if (
    /\b(?:i\s+)?(?:agree|accept).{0,40}\bterms\b/i.test(text) &&
    TERMS_AFFIRM_RE.test(text)
  ) {
    return { ...draft, terms_confirmed: true };
  }
  if (!SHORT_AFFIRM_RE.test(text) && !isBotBookingConfirm(text)) return draft;
  // Standalone terms prompt, or draft summary that already linked T&Cs.
  if (lastAssistantAskedTermsAccept(transcript)) {
    return { ...draft, terms_confirmed: true };
  }
  if (lastAssistantAskedBookingConfirm(transcript)) {
    const last = [...transcript].reverse().find((m) => m.role === "assistant");
    if (
      last &&
      /terms\s*&\s*conditions|accepts the terms|\/terms/i.test(last.content)
    ) {
      return { ...draft, terms_confirmed: true };
    }
  }
  return draft;
}

export function formatTermsAcceptReply(resort: Resort): string {
  const termsUrl = resortTermsUrl(resort);
  const hasTerms = Boolean(resort.terms_and_conditions.trim());
  if (!hasTerms) {
    return "House terms are not published yet. Ask the owner to publish terms before we can create a hold.";
  }
  return [
    `Please read the Terms & Conditions before confirming: ${termsUrl}`,
    "Or reply *CANCEL* if you want to cancel this booking.",
    "",
    "Reply *YES* if you accept them. I will then send your booking number and payment link.",
  ].join("\n");
}

/** Language → privacy → booking fields. Never skip the session gates. */
export function formatNextBookingStepReply(
  draft: BotBookingDraft,
  rates: RateItem[] = [],
  remainingByStayId?: Map<string, number>,
): string {
  if (!draft.preferred_language) {
    return "Before we continue — would you like English or Filipino for this chat?";
  }
  if (!draft.privacy_confirmed) {
    return "Thanks. For data privacy — do you agree to share your name, phone, and stay details for this booking? Reply *YES* if you are okay with that.";
  }
  return formatMissingDraftReply(draft, rates, remainingByStayId);
}

/** Offer published stays — guests should pick from this list, not invent names. */
export function formatStayChoicesReply(
  draft: BotBookingDraft,
  rates: RateItem[],
  /** Remaining units by stay id for the draft dates (omit = unknown / not checked). */
  remainingByStayId?: Map<string, number>,
): string {
  const stays = rates.filter((r) => r.active && r.kind === "stay");
  if (!stays.length) {
    return "We do not have published rooms yet. I will note your dates and the owner can confirm options.";
  }

  const datesKnown = Boolean(
    draft.check_in && draft.check_out && draft.check_out > draft.check_in,
  );
  const dateLabel =
    datesKnown ? `${draft.check_in} → ${draft.check_out}` : "";

  const lineFor = (s: RateItem): string => {
    const max = effectiveCapacity(s);
    if (!remainingByStayId) return `• *${s.name}* (up to ${max} pax)`;
    const free = remainingByStayId.get(s.id) ?? 0;
    if (free < 1) {
      return `• *${s.name}* (up to ${max} pax) — fully booked for ${dateLabel}`;
    }
    return `• *${s.name}* (up to ${max} pax, ${free} free for ${dateLabel})`;
  };

  const openStays = remainingByStayId
    ? stays.filter((s) => (remainingByStayId.get(s.id) ?? 0) > 0)
    : stays;

  const guests = draft.guests_count;
  if (guests != null && guests > 0) {
    const fitting = openStays.filter((s) => effectiveCapacity(s) >= guests);
    if (fitting.length === 1) {
      return [
        `For *${guests}* guests, *${fitting[0].name}* fits (up to ${effectiveCapacity(fitting[0])} pax).`,
        "Reply with that stay name to continue, or pick another open option:",
        ...openStays.map(lineFor),
      ].join("\n");
    }
    if (fitting.length > 1) {
      return [
        `For *${guests}* guests, these stays fit${datesKnown ? ` and are open for *${dateLabel}*` : ""}:`,
        ...fitting.map(lineFor),
        "",
        "Which one would you like? You can also combine more than one.",
      ].join("\n");
    }
    if (openStays.length) {
      return [
        `For *${guests}* guests, no single open stay is large enough on its own${datesKnown ? ` for *${dateLabel}*` : ""}. Options still free:`,
        ...openStays.map(lineFor),
        "",
        "Tell me which ones to combine for your group.",
      ].join("\n");
    }
    return datesKnown
      ? `Nothing is free for *${dateLabel}* right now. Share other dates and I will check again.`
      : `No published stay fits *${guests}* guests alone. Share dates so I can check combinations.`;
  }

  if (datesKnown && remainingByStayId && openStays.length === 0) {
    return `All published stays are fully booked for *${dateLabel}*. Share other dates and I will check again.`;
  }

  return [
    datesKnown
      ? `Here are the published stays for *${dateLabel}*:`
      : "Here are the published stays:",
    ...(openStays.length ? openStays : stays).map(lineFor),
    "",
    "How many guests are staying, and which of these would you like?",
  ].join("\n");
}

/** Live remaining units for draft dates (empty map if dates are incomplete). */
export async function remainingUnitsForDraftDates(
  resortId: string,
  draft: BotBookingDraft,
  rates: RateItem[],
): Promise<Map<string, number> | undefined> {
  if (
    !draft.check_in ||
    !draft.check_out ||
    draft.check_out <= draft.check_in
  ) {
    return undefined;
  }
  const bookings = await listAvailabilityBookings(
    resortId,
    draft.check_in,
    draft.check_out,
    [...SERVER_HOLD_STATUSES],
  );
  const map = new Map<string, number>();
  for (const stay of rates.filter((r) => r.active && r.kind === "stay")) {
    map.set(
      stay.id,
      remainingUnits(
        stay.id,
        stay.units_count,
        draft.check_in,
        draft.check_out,
        bookings,
      ),
    );
  }
  return map;
}

export function sessionBookingGatesReady(draft: BotBookingDraft): boolean {
  return Boolean(draft.preferred_language) && draft.privacy_confirmed;
}

/** Any stay/guest field already captured — used to keep language → privacy on track. */
export function draftHasBookingProgress(draft: BotBookingDraft): boolean {
  return Boolean(
    draft.guest_name.trim() ||
      draft.guest_phone.trim() ||
      draft.check_in ||
      draft.check_out ||
      (draft.guests_count != null && draft.guests_count > 0) ||
      draft.rate_item_id ||
      (draft.stay_lines?.length ?? 0) > 0,
  );
}

export function formatMissingDraftReply(
  draft: BotBookingDraft,
  rates: RateItem[] = [],
  remainingByStayId?: Map<string, number>,
): string {
  const missing = draftMissingFields(draft);
  if (!missing.length) {
    return "Looks complete. Reply *YES* if you want me to hold these dates.";
  }

  // Stay unknown → show published options; never ask guests to invent room names.
  if (missing.length === 1 && missing[0] === "stay") {
    return formatStayChoicesReply(draft, rates, remainingByStayId);
  }

  const ask: Record<string, string> = {
    "guest name": "your full name",
    phone: "your mobile number",
    "check-in": "check-in date",
    "check-out": "check-out date",
    "guest count": "how many guests",
    stay: "which published stay you want (from the list)",
  };
  const needed = missing
    .filter((m) => m !== "stay")
    .map((m) => ask[m] ?? m);
  const needsStay = missing.includes("stay");

  if (!needed.length && needsStay) {
    return formatStayChoicesReply(draft, rates, remainingByStayId);
  }

  let lead: string;
  if (needed.length === 1) {
    lead = `Got it — please send ${needed[0]} next.`;
  } else {
    lead = `Thanks. I still need ${needed.slice(0, -1).join(", ")}, and ${needed[needed.length - 1]}. You can send them in one message in any order.`;
  }

  if (!needsStay) return lead;
  return `${lead}\n\n${formatStayChoicesReply(draft, rates, remainingByStayId)}`;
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
  if (!draft.rate_item_id && !(draft.stay_lines?.length > 0)) {
    missing.push("stay");
  }
  return missing;
}

export function isBotBookingDraftComplete(draft: BotBookingDraft): boolean {
  return draftMissingFields(draft).length === 0;
}

/** True when any stay night is Friday or Saturday on the calendar date. */
export function isWeekendStay(checkIn: string, checkOut: string): boolean {
  const quote = quoteStay({
    checkIn,
    checkOut,
    weekdayCentavos: 0,
    weekendCentavos: 0,
  });
  return Boolean(quote && quote.weekendNights > 0);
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
  transcript: BotChatTurn[] = [],
): BotBookingDraft {
  const base = prev ?? emptyBotBookingDraft();
  const next: BotBookingDraft = {
    ...emptyBotBookingDraft(),
    ...base,
    stay_lines: [...(base.stay_lines ?? [])],
    privacy_confirmed: Boolean(base.privacy_confirmed),
    terms_confirmed: Boolean(base.terms_confirmed),
    preferred_language: base.preferred_language ?? null,
    guest_name:
      base.guest_name.trim() && looksLikePersonName(base.guest_name)
        ? base.guest_name.trim()
        : "",
  };
  const text = message.trim();
  if (!text || isBotBookingConfirm(text)) return next;

  const prevCheckIn = next.check_in;
  const prevCheckOut = next.check_out;
  const dates = [...text.matchAll(ISO_DATE_RE)].map((m) => m[1]);
  ISO_DATE_RE.lastIndex = 0;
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
  } else {
    const loose = parseLooseStayDates(text);
    if (loose) {
      next.check_in = loose.check_in;
      next.check_out = loose.check_out;
    }
  }
  // Changing an existing date window → drop prior stay so live remaining is re-offered.
  // First-time dates on a draft that already named a stay keep that pick.
  if (
    prevCheckIn &&
    prevCheckOut &&
    next.check_in &&
    next.check_out &&
    (next.check_in !== prevCheckIn || next.check_out !== prevCheckOut)
  ) {
    next.rate_item_id = "";
    next.unit_label = "";
    next.stay_lines = [];
    next.terms_confirmed = false;
  }

  const party = extractPartySize(text, transcript);
  if (party != null) next.guests_count = party;

  const phone = text.match(PHONE_RE);
  if (phone) next.guest_phone = normalizePhPhone(phone[0]);

  const labeledName = text.match(NAME_RE)?.[1]
    ?.replace(/\s+/g, " ")
    .trim()
    .replace(/[.,;:]+$/g, "");
  if (labeledName && looksLikePersonName(labeledName)) {
    next.guest_name = labeledName;
  } else if (!next.guest_name.trim()) {
    const extracted = extractGuestName(text);
    if (extracted) next.guest_name = extracted;
  }

  const matched = matchAllStayNames(text, rates);
  if (matched.length > 1 || /\+|&|\band\b/i.test(text)) {
    const ids = new Map<string, number>();
    for (const line of next.stay_lines) {
      ids.set(line.id, Math.max(1, line.quantity));
    }
    for (const stay of matched) {
      ids.set(stay.id, Math.max(1, ids.get(stay.id) ?? 1));
    }
    next.stay_lines = [...ids.entries()].map(([id, quantity]) => ({
      id,
      quantity,
    }));
    syncPrimaryStay(next, rates);
  } else if (matched.length === 1) {
    const stay = matched[0];
    const adding = /\badd\b|\balso\b|\bplus\b|\banother\b/i.test(text);
    if (adding && next.rate_item_id && next.rate_item_id !== stay.id) {
      const ids = new Map<string, number>();
      for (const line of resolveDraftStayLines(next, rates)) {
        ids.set(line.stay.id, line.quantity);
      }
      ids.set(stay.id, Math.max(1, ids.get(stay.id) ?? 1));
      next.stay_lines = [...ids.entries()].map(([id, quantity]) => ({
        id,
        quantity,
      }));
      syncPrimaryStay(next, rates);
    } else if (!adding || !next.rate_item_id) {
      next.rate_item_id = stay.id;
      next.unit_label = stay.name;
      if (!next.stay_lines.length) {
        next.stay_lines = [{ id: stay.id, quantity: 1 }];
      }
    }
  } else {
    const stay = matchStayName(text, rates);
    if (stay) {
      next.rate_item_id = stay.id;
      next.unit_label = stay.name;
      if (!next.stay_lines.length) {
        next.stay_lines = [{ id: stay.id, quantity: 1 }];
      }
    }
  }

  return next;
}

export function quoteBotStayDraft(
  draft: BotBookingDraft,
  stay: RateItem,
): BotBookingQuote {
  return quoteBotDraft(draft, [{ stay, quantity: 1 }]);
}

/** Quote one or more stays + required extra-pax fees (no catalog addon prices beyond fee lines). */
export function quoteBotDraft(
  draft: BotBookingDraft,
  lines: { stay: RateItem; quantity: number }[],
): BotBookingQuote {
  if (!draft.check_in || !draft.check_out || draft.check_out <= draft.check_in) {
    throw Object.assign(new Error("invalid_dates"), { status: 400 });
  }
  if (!lines.length) {
    throw Object.assign(new Error("Stay not found"), { status: 400 });
  }
  const nights = nightsBetween(draft.check_in, draft.check_out);
  const weekend = isWeekendStay(draft.check_in, draft.check_out);
  let stayTotal = 0;
  let nightRate = 0;
  for (const row of lines) {
    const quoted = quoteStay({
      checkIn: draft.check_in,
      checkOut: draft.check_out,
      weekdayCentavos: row.stay.weekday_rate_centavos,
      weekendCentavos: row.stay.weekend_rate_centavos,
    });
    if (!quoted) {
      throw Object.assign(new Error("invalid_dates"), { status: 400 });
    }
    nightRate +=
      (isWeekendNight(draft.check_in)
        ? row.stay.weekend_rate_centavos
        : row.stay.weekday_rate_centavos) * row.quantity;
    stayTotal += quoted.total * row.quantity;
  }
  const guests = draft.guests_count ?? 0;
  const paxPlan = planExtraPax(lines, guests);
  let extraFees = 0;
  for (const row of lines) {
    const extra = paxPlan.extraByStayId[row.stay.id] ?? 0;
    if (extra < 1 || row.stay.extra_pax_fee_centavos < 1) continue;
    extraFees += row.stay.extra_pax_fee_centavos * extra * nights;
  }
  // Required extra-bed add-on: charge weekday addon rate × qty when linked.
  // shortcut: uses stay.extra_bed rates from rate_items only if present on lines' stays via id lookup later in create.
  const total = stayTotal + extraFees;
  const deposit = Math.max(Math.round(total / 2), 1);
  return {
    nights,
    weekend,
    night_rate_centavos: nightRate,
    total_centavos: total,
    deposit_centavos: deposit,
    unit_label: lines.map((l) => l.stay.name).join(" + "),
    rate_item_id: lines[0].stay.id,
  };
}

export type OverflowStayOffer = {
  stay: RateItem;
  remaining: number;
  maxBeds: number;
};

/**
 * Guest count over one stay's hard max: prefer adding another room/villa
 * on the same dates; different dates only when nothing else is free.
 * shortcut: suggests multi-stay; single-stay YES hold still rejects over-max.
 */
export function buildOverCapacitySuggestion(input: {
  primary: RateItem;
  guests: number;
  checkIn?: string;
  checkOut?: string;
  /** Other stays with ≥1 free unit (or catalog units when dates unknown). */
  availableOthers: OverflowStayOffer[];
}): string {
  const primaryMax = effectiveCapacity(input.primary);
  const guests = Math.max(0, input.guests);
  const shortfall = Math.max(0, guests - primaryMax);
  const datesKnown = Boolean(
    input.checkIn &&
      input.checkOut &&
      input.checkOut > input.checkIn,
  );
  const dateLabel = datesKnown
    ? `${input.checkIn} → ${input.checkOut}`
    : null;

  const header = `*${input.primary.name}* sleeps up to *${primaryMax}* guests. Your group of *${guests}* needs about *${shortfall}* more bed${shortfall === 1 ? "" : "s"}.`;

  const others = [...input.availableOthers].sort(
    (a, b) => a.maxBeds - b.maxBeds || a.stay.name.localeCompare(b.stay.name),
  );

  if (others.length === 0) {
    if (datesKnown) {
      return [
        header,
        "",
        `No other room or villa is free for *${dateLabel}*.`,
        "Last resort: pick *other dates*, and I can re-check which stays fit your group.",
      ].join("\n");
    }
    return [
      header,
      "",
      "There is no other published room or villa to add right now.",
      "Share preferred dates and I will re-check — changing dates is the last resort if nothing fits.",
    ].join("\n");
  }

  const covering = others.filter((o) => o.maxBeds >= shortfall);
  if (covering.length > 0) {
    const lines = covering.slice(0, 4).map((o) => {
      const free =
        datesKnown && o.remaining > 0
          ? `, ${o.remaining} free for those dates`
          : "";
      return `• *${o.stay.name}* (up to ${o.maxBeds} pax${free})`;
    });
    const open = [
      header,
      "",
      datesKnown
        ? `For *${dateLabel}*, you can keep *${input.primary.name}* and add:`
        : `Best next step: keep *${input.primary.name}* and add another stay:`,
      ...lines,
      "",
      "Tell me which extra stay to add (same dates).",
    ];
    if (!datesKnown) {
      open.push(
        "Share check-in and check-out so I can confirm they are free — other dates only if nothing is available.",
      );
    }
    return open.join("\n");
  }

  const pool = others.reduce((sum, o) => sum + o.maxBeds * o.remaining, 0);
  if (pool >= shortfall) {
    const lines = others.slice(0, 5).map((o) => {
      const free = datesKnown ? `, ${o.remaining} free` : "";
      return `• *${o.stay.name}* (up to ${o.maxBeds} pax${free})`;
    });
    return [
      header,
      "",
      datesKnown
        ? `No single add-on covers the shortfall alone for *${dateLabel}*, but combining these available stays can:`
        : "No single add-on covers the shortfall alone, but combining these stays can:",
      ...lines,
      "",
      "Say which rooms/villas to combine. Other dates only if this still is not enough.",
    ].join("\n");
  }

  if (datesKnown) {
    return [
      header,
      "",
      `Other stays on *${dateLabel}* do not have enough free beds for the extra *${shortfall}* guests.`,
      "Last resort: share *other dates* and I will check again which rooms/villas fit.",
    ].join("\n");
  }

  return [
    header,
    "",
    "Published add-on stays may not cover that shortfall alone. Share check-in and check-out so I can check live availability — other dates are the last resort.",
  ].join("\n");
}

export async function suggestOverCapacityOptions(input: {
  resortId: string;
  primary: RateItem;
  guests: number;
  checkIn?: string;
  checkOut?: string;
  rates: RateItem[];
}): Promise<string> {
  const others = input.rates.filter(
    (r) =>
      r.active &&
      r.kind === "stay" &&
      r.id !== input.primary.id,
  );
  const checkIn = input.checkIn?.trim() || "";
  const checkOut = input.checkOut?.trim() || "";
  const datesKnown = Boolean(checkIn && checkOut && checkOut > checkIn);

  let availableOthers: OverflowStayOffer[] = [];
  if (datesKnown) {
    const bookings = await listAvailabilityBookings(
      input.resortId,
      checkIn,
      checkOut,
      [...SERVER_HOLD_STATUSES],
    );
    for (const stay of others) {
      const free = remainingUnits(
        stay.id,
        stay.units_count,
        checkIn,
        checkOut,
        bookings,
      );
      if (free < 1) continue;
      availableOthers.push({
        stay,
        remaining: free,
        maxBeds: effectiveCapacity(stay),
      });
    }
  } else {
    availableOthers = others.map((stay) => ({
      stay,
      remaining: Math.max(1, stay.units_count),
      maxBeds: effectiveCapacity(stay),
    }));
  }

  return buildOverCapacitySuggestion({
    primary: input.primary,
    guests: input.guests,
    checkIn: datesKnown ? checkIn : undefined,
    checkOut: datesKnown ? checkOut : undefined,
    availableOthers,
  });
}

export async function checkBotDraftAvailability(
  resortId: string,
  draft: BotBookingDraft,
  rates: RateItem[],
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
  const lines = resolveDraftStayLines(draft, rates);
  if (!lines.length) {
    return { ok: false, reason: "Stay not found." };
  }
  const maxBeds = draftMaxBeds(draft, rates);
  if (guests > maxBeds) {
    const label = lines.map((l) => l.stay.name).join(" + ");
    return {
      ok: false,
      reason: `${label} sleeps up to ${maxBeds} guests combined.`,
    };
  }
  const bookings = await listAvailabilityBookings(
    resortId,
    draft.check_in,
    draft.check_out,
    [...SERVER_HOLD_STATUSES],
  );
  for (const row of lines) {
    const free = remainingUnits(
      row.stay.id,
      row.stay.units_count,
      draft.check_in,
      draft.check_out,
      bookings,
    );
    if (free < row.quantity) {
      return {
        ok: false,
        reason: `${row.stay.name} is fully booked for ${draft.check_in} to ${draft.check_out}. Pick other dates or another stay.`,
      };
    }
  }
  return { ok: true };
}

export function formatBotBookingSummary(
  draft: BotBookingDraft,
  quote: BotBookingQuote,
  paymentInstructions: string,
  resort?: Pick<Resort, "slug" | "terms_and_conditions">,
): string {
  const pay = paymentInstructions.trim();
  const lines = [
    "Booking draft:",
    `• Guest: ${draft.guest_name}`,
    `• Phone: ${draft.guest_phone}`,
    `• Stay: ${quote.unit_label}`,
    `• Dates: ${draft.check_in} → ${draft.check_out} (${quote.nights} night${quote.nights === 1 ? "" : "s"}, Friday and Saturday nights use the weekend rate)`,
    `• Guests: ${draft.guests_count}`,
    `• Total: *${formatPhp(quote.total_centavos)}*`,
    `• Deposit due (50%): *${formatPhp(quote.deposit_centavos)}*`,
  ];
  if (pay) {
    lines.push("", "Deposit steps after confirm:", pay);
  }
  if (resort?.terms_and_conditions?.trim()) {
    lines.push(
      "",
      `Please read the Terms & Conditions before confirming: ${resortTermsUrl(resort)}`,
      "Or reply *CANCEL* if you want to cancel this booking.",
    );
  } else {
    lines.push(
      "",
      "Or reply *CANCEL* if you want to cancel this booking.",
    );
  }
  lines.push("", "Reply *YES* to confirm (this accepts the terms).");
  return lines.join("\n");
}

export function formatCreatedHoldReply(
  booking: BotSandboxBookingResult,
): string {
  const lines = [
    `Hold created. Booking number: *${booking.booking_number}*.`,
    `Status: inquiry. Deposit due: *${formatPhp(booking.deposit_pesos * 100)}*.`,
    "",
    `Pay and view details here: ${booking.confirmation_url}`,
    `You can also look up booking *${booking.booking_number}* at ${botAppOrigin()}/guest`,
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

function buildBotAddonSnapshot(
  lines: { stay: RateItem; quantity: number }[],
  guests: number,
  nights: number,
  rates: RateItem[],
): string {
  const paxPlan = planExtraPax(lines, guests);
  const snapshot: BookingLine[] = lines.map((row) => ({
    kind: "stay",
    id: row.stay.id,
    name: row.stay.name,
    quantity: row.quantity,
    amount_centavos: 0,
  }));
  for (const [addonId, qty] of Object.entries(paxPlan.extraBedQtyByAddonId)) {
    const addon = rates.find((r) => r.id === addonId && r.kind === "addon");
    if (!addon) continue;
    snapshot.push({
      kind: "addon",
      id: addon.id,
      name: addon.name,
      quantity: qty,
      amount_centavos: addon.weekday_rate_centavos * qty,
    });
  }
  for (const row of lines) {
    const extra = paxPlan.extraByStayId[row.stay.id] ?? 0;
    if (extra < 1 || row.stay.extra_pax_fee_centavos < 1) continue;
    snapshot.push({
      kind: "addon",
      id: `extra_pax:${row.stay.id}`,
      name: `Extra guest (${row.stay.name})`,
      quantity: extra,
      amount_centavos: row.stay.extra_pax_fee_centavos * extra * nights,
    });
  }
  return JSON.stringify(snapshot);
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
  const lines = resolveDraftStayLines(draft, rates);
  if (!lines.length) {
    throw Object.assign(new Error("Stay not found"), { status: 400 });
  }
  const avail = await checkBotDraftAvailability(resort.id, draft, rates);
  if (!avail.ok) {
    throw Object.assign(new Error(avail.reason), { status: 409 });
  }
  const quote = quoteBotDraft(draft, lines);
  // Include required extra-bed add-on pesos in total when present.
  const nights = quote.nights;
  const paxPlan = planExtraPax(lines, draft.guests_count!);
  let addonExtra = 0;
  for (const [addonId, qty] of Object.entries(paxPlan.extraBedQtyByAddonId)) {
    const addon = rates.find((r) => r.id === addonId && r.kind === "addon");
    if (addon) addonExtra += addon.weekday_rate_centavos * qty;
  }
  const totalCentavos = quote.total_centavos + addonExtra;
  const depositCentavos = Math.max(Math.round(totalCentavos / 2), 1);
  const terms = resort.terms_and_conditions.trim();
  if (!terms) {
    throw Object.assign(new Error("Terms are not published yet"), {
      status: 400,
    });
  }
  if (!draft.terms_confirmed) {
    throw Object.assign(new Error("Guest must accept house terms first"), {
      status: 400,
    });
  }
  if (!looksLikePersonName(draft.guest_name)) {
    throw Object.assign(new Error("A real guest name is required"), {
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
    total_amount: centavosToPesos(totalCentavos),
    deposit_amount: centavosToPesos(depositCentavos),
    terms_signature: draft.guest_name.trim(),
    terms_text: terms,
    rateItemId: lines[0].stay.id,
    unitLabel: quote.unit_label,
    stayLines: lines.map((l) => ({ id: l.stay.id, quantity: l.quantity })),
    addonSnapshot: buildBotAddonSnapshot(
      lines,
      draft.guests_count!,
      nights,
      rates,
    ),
    source: "bot_sandbox",
    notes: "Awaiting owner deposit confirmation (bot sandbox)",
  });
  return toSandboxBookingResult(booking, resort.payment_instructions);
}

export function toSandboxBookingResult(
  booking: BookingWithMoney,
  paymentInstructions: string,
): BotSandboxBookingResult {
  const origin = botAppOrigin();
  return {
    id: booking.id,
    booking_number: booking.booking_number,
    public_token: booking.public_token,
    confirmation_url: `${origin}/b/${booking.public_token}`,
    deposit_pesos: centavosToPesos(booking.deposit_amount_centavos),
    total_pesos: centavosToPesos(booking.total_amount_centavos),
    payment_instructions: paymentInstructions.trim(),
  };
}
