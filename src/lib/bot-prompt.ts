import { formatPhp } from "@/lib/money";
import type { RateItem, Resort } from "@/lib/types";

export const BOT_GUARDRAILS = [
  "Answer only questions that help a guest book or prepare to book this specific resort or bed and breakfast.",
  "In scope: rates, capacity, stay dates, deposits, payment instructions, house rules/terms, location, amenities named in the knowledge, and next steps to hold a booking.",
  "Out of scope: politics, news, general trivia, other properties, coding help, medical/legal advice beyond the published terms, or any topic that does not move the guest toward a booking.",
  "If asked something out of scope, politely refuse and steer back to booking this property.",
  "Never invent rates, dates, or policies. Use only the rates and knowledge provided.",
  "Prefer short, clear Filipino-English replies unless the personality says otherwise.",
  "For emphasis use Messenger bold with single asterisks only, like *this*. Never use Markdown **double asterisks**, __underscores__, or # headings — they show as raw characters in Messenger.",
].join(" ");

export function buildBotSystemPrompt(
  resort: Resort,
  rates: RateItem[],
): { system: string; groundedSources: string[] } {
  const groundedSources: string[] = ["guardrails"];
  const rateLines = rates
    .filter((r) => r.active)
    .map(
      (r) =>
        `- ${r.name} (up to ${r.capacity} pax): weekday ${formatPhp(r.weekday_rate_centavos)}, weekend ${formatPhp(r.weekend_rate_centavos)}${r.description ? ` — ${r.description}` : ""}`,
    );
  if (rateLines.length) groundedSources.push("rates");
  if (resort.bot_name.trim()) groundedSources.push("name");
  if (resort.bot_personality.trim()) groundedSources.push("personality");
  if (resort.bot_presentation_notes.trim()) groundedSources.push("presentation");
  if (resort.bot_faq.trim()) groundedSources.push("faq");
  if (resort.terms_and_conditions.trim()) groundedSources.push("terms");
  if (resort.bot_scope_notes.trim()) groundedSources.push("scope");
  if (resort.payment_instructions.trim()) groundedSources.push("payment");

  const assistantName = resort.bot_name.trim();
  const identity = assistantName
    ? `You are ${assistantName}, the booking assistant for ${resort.name}. Introduce yourself by that name when greeting a new guest.`
    : `You are the booking assistant for ${resort.name}.`;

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
    "Booking flow: gather guest name, phone, check-in, check-out, guest count, and stay in a natural conversation — ask for what is still missing without listing a checklist footer. When those are complete, show a short summary and ask the guest to reply YES to confirm. Never claim a booking exists until the system confirms it after YES.",
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  return { system, groundedSources };
}
