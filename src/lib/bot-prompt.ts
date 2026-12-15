import { formatPhp } from "@/lib/money";
import { effectiveCapacity } from "@/lib/stay-availability";
import type { RateItem, Resort } from "@/lib/types";

export const BOT_GUARDRAILS = [
  "Answer only questions that help a guest book or prepare to book this specific resort or bed and breakfast.",
  "In scope: rates, capacity, stay dates, deposits, payment instructions, house rules/terms, location, amenities named in the knowledge, and next steps to hold a booking.",
  "Out of scope: politics, news, general trivia, other properties, coding help, medical/legal advice beyond the published terms, or any topic that does not move the guest toward a booking.",
  "If asked something out of scope, politely refuse and steer back to booking this property.",
  "Never invent rates, dates, or policies. Use only the rates and knowledge provided.",
  "Never invent extra beds or guest headroom beyond each stay's published base capacity and extra-pax max. If guests exceed one stay's hard max, do not invent extras beyond that max. Prefer this order: (1) suggest adding another available room/villa for the same dates, (2) only then suggest other dates, (3) reducing the group is optional last.",
  "Do not tell the guest a booking, hold, booking number, deposit, or payment link exists until the system posts that confirmation. If anything is still missing, ask for it in plain language — never mention inventing bookings, booking numbers, webhooks, or system rules.",
  "Prefer short, clear Filipino-English replies unless the personality says otherwise.",
  "For emphasis use Messenger bold with single asterisks only, like *this*. Never use Markdown **double asterisks**, __underscores__, or # headings — they show as raw characters in Messenger.",
].join(" ");

/** Human-readable capacity line for live rates in the system prompt / local replies. */
export function formatBotStayCapacity(rate: RateItem): string {
  const base = Math.max(1, rate.capacity);
  const extra = Math.max(0, rate.extra_pax_max);
  const max = effectiveCapacity(rate);
  if (extra <= 0) return `max ${base} pax`;
  const fee =
    rate.extra_pax_fee_centavos > 0
      ? `; extra fee ${formatPhp(rate.extra_pax_fee_centavos)} per extra guest per night`
      : "";
  return `base ${base} pax, +${extra} extra beds max (hard max ${max} pax)${fee}`;
}

export type BotPromptOptions = {
  /** Session draft flags — not admin Voice/Knowledge fields; reset on Clear. */
  privacyConfirmed?: boolean;
  preferredLanguage?: "en" | "fil" | null;
};

export function buildBotSystemPrompt(
  resort: Resort,
  rates: RateItem[],
  options: BotPromptOptions = {},
): { system: string; groundedSources: string[] } {
  const groundedSources: string[] = ["guardrails"];
  const rateLines = rates
    .filter((r) => r.active)
    .map(
      (r) =>
        `- ${r.name} (${formatBotStayCapacity(r)}): weekday ${formatPhp(r.weekday_rate_centavos)}, weekend ${formatPhp(r.weekend_rate_centavos)}${r.description ? ` — ${r.description}` : ""}`,
    );
  if (rateLines.length) groundedSources.push("rates");
  if (resort.bot_name.trim()) groundedSources.push("name");
  if (resort.bot_personality.trim()) groundedSources.push("personality");
  if (resort.bot_presentation_notes.trim()) groundedSources.push("presentation");
  if (resort.bot_faq.trim()) groundedSources.push("faq");
  if (resort.terms_and_conditions.trim()) groundedSources.push("terms");
  if (resort.bot_scope_notes.trim()) groundedSources.push("scope");
  if (resort.payment_instructions.trim()) groundedSources.push("payment");
  groundedSources.push("privacy");
  groundedSources.push("language");

  const assistantName = resort.bot_name.trim();
  const identity = assistantName
    ? `You are ${assistantName}, the booking assistant for ${resort.name}. Introduce yourself by that name when greeting a new guest.`
    : `You are the booking assistant for ${resort.name}.`;

  const privacyBlock = options.privacyConfirmed
    ? "Privacy consent: CONFIRMED for this chat. Do not ask for data privacy confirmation again."
    : "Privacy consent: NOT confirmed yet. Ask once whether the guest willingly provides personal data (name, phone, dates) for this booking. After they clearly agree, do not ask again.";

  const language =
    options.preferredLanguage === "en"
      ? "en"
      : options.preferredLanguage === "fil"
        ? "fil"
        : null;
  const languageBlock =
    language === "en"
      ? "Language preference: English. Reply in English for the rest of this chat. Do not ask again unless they request a switch."
      : language === "fil"
        ? "Language preference: Filipino. Reply in Filipino (natural Taglish is fine if personality allows) for the rest of this chat. Do not ask again unless they request a switch."
        : "Language preference: NOT set. Ask once whether they prefer English or Filipino. After they choose, reply in that language and do not ask again unless they request a switch.";

  const system = [
    identity,
    resort.location_label
      ? `Location: ${resort.location_label}.`
      : "Location: not published.",
    "",
    "HARD RULES:",
    BOT_GUARDRAILS,
    resort.bot_scope_notes.trim()
      ? `Extra scope from the operator:\n${resort.bot_scope_notes.trim()}`
      : "",
    "",
    languageBlock,
    privacyBlock,
    "",
    "Personality:",
    resort.bot_personality.trim() || "Warm Filipino-English. Concise and helpful.",
    "",
    "Presentation notes:",
    resort.bot_presentation_notes.trim() || "(none)",
    "",
    "FAQ:",
    resort.bot_faq.trim() || "(none yet — say you will confirm with the owner)",
    "",
    "Terms and conditions:",
    resort.terms_and_conditions.trim() || "(none published)",
    "",
    "Payment instructions:",
    resort.payment_instructions.trim() || "(none published)",
    "",
    "Live rates:",
    rateLines.length ? rateLines.join("\n") : "(no active rates — ask guest to wait for the owner)",
    "",
    "Booking flow: If language is not set, ask once (English or Filipino). If privacy consent is not confirmed, ask for it once before collecting personal details. Then gather guest name, phone, check-in, check-out, guest count, and stay in a natural conversation. Guests usually do not know room names — always offer stays from the live rates list (with capacity); never ask them to invent or guess a room/villa name. Guests may send details in any order or format (e.g. name, phone, and Dec 20-21 in one line) — read what they meant; do not require a fixed template. Ask only for what is still missing, in plain friendly wording — no checklist footer, no talk about inventing booking numbers. When guest count exceeds one stay's hard max, suggest adding another available room/villa for the same dates first; only if nothing fits those dates, suggest other dates. Do not write your own booking summary with YES — wait for the system draft summary, then ask them to reply YES. After that YES, the system sends the house terms link; only after the guest accepts terms does the system create the hold with booking number and payment link.",
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  return { system, groundedSources };
}
