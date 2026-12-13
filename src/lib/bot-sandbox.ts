import { buildBotSystemPrompt } from "@/lib/bot-prompt";
import { formatPhp } from "@/lib/money";
import { listActiveRateItems } from "@/lib/rates";
import { getResortById } from "@/lib/resorts";
import type { RateItem, Resort } from "@/lib/types";

export type SandboxChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type SandboxChatResult = {
  reply: string;
  groundedSources: string[];
  mode: "llm" | "local";
};

const OFF_TOPIC =
  /election|president|politics|war|crypto|bitcoin|stock market|write code|python|javascript|recipe|weather in|who won|nba|football|movie|celebrity/i;

const BOOKING_TOPIC =
  /book|rate|price|peso|₱|pax|guest|check.?in|check.?out|deposit|gcash|pay|term|rule|faq|avail|vacanc|weekend|weekday|pool|villa|room|stay|night|cancel|location|address|how much|slot|date/i;

function llmConfigured(): {
  baseUrl: string;
  apiKey: string;
  model: string;
} | null {
  const baseUrl = process.env.UMAYKAN_LLM_BASE_URL?.trim();
  const apiKey = process.env.UMAYKAN_LLM_API_KEY?.trim();
  if (!baseUrl || !apiKey) return null;
  return {
    baseUrl: baseUrl.replace(/\/$/, ""),
    apiKey,
    model: process.env.UMAYKAN_LLM_MODEL?.trim() || "gpt-4o-mini",
  };
}

function localReply(
  resort: Resort,
  rates: RateItem[],
  message: string,
): string {
  const text = message.trim();
  if (!text) {
    return `Ask about rates, dates, deposits, or house rules for ${resort.name}.`;
  }
  if (OFF_TOPIC.test(text) && !BOOKING_TOPIC.test(text)) {
    return `I only help with booking ${resort.name} — rates, dates, deposits, and house rules. What dates are you looking at?`;
  }
  if (!BOOKING_TOPIC.test(text) && !/hi|hello|hey|good (morning|afternoon|evening)/i.test(text)) {
    return `I stay on booking topics for ${resort.name}. Ask about weekday/weekend rates, capacity, deposits, or terms.`;
  }
  if (/hi|hello|hey|good (morning|afternoon|evening)/i.test(text) && !BOOKING_TOPIC.test(text)) {
    return `Hello! I can help you book ${resort.name}. Ask about rates, available dates, or how deposits work.`;
  }
  if (/rate|price|how much|peso|₱|weekday|weekend/i.test(text)) {
    if (rates.length === 0) {
      return `We have not published rates yet for ${resort.name}. The owner will confirm pricing shortly.`;
    }
    const lines = rates.map(
      (r) =>
        `${r.name}: weekday ${formatPhp(r.weekday_rate_centavos)}, weekend ${formatPhp(r.weekend_rate_centavos)} (up to ${r.capacity} pax)`,
    );
    return `Here are the live rates for ${resort.name}:\n${lines.join("\n")}\nWant me to walk you through a deposit hold?`;
  }
  if (/term|rule|policy|cancel/i.test(text)) {
    const terms = resort.terms_and_conditions.trim();
    if (!terms) {
      return `House terms are not published yet. Ask the owner before you book.`;
    }
    return `Here is what guests accept before booking:\n${terms.slice(0, 1200)}${terms.length > 1200 ? "…" : ""}`;
  }
  if (/deposit|gcash|pay|payment/i.test(text)) {
    const pay = resort.payment_instructions.trim();
    return pay
      ? `Deposit steps:\n${pay}`
      : `Send the deposit using the owner's QR or account after you accept terms. The owner confirms before the stay is reserved.`;
  }
  if (/faq|question/i.test(text) && resort.bot_faq.trim()) {
    return resort.bot_faq.trim().slice(0, 1200);
  }
  if (/location|address|where/i.test(text)) {
    return resort.location_label
      ? `${resort.name} is in ${resort.location_label}. Exact pin is shared after the deposit is confirmed.`
      : `Location details will be shared after your deposit is confirmed.`;
  }
  return `I can help you book ${resort.name}: rates, dates, deposits, and house rules. What would you like to know?`;
}

async function llmReply(
  system: string,
  transcript: SandboxChatMessage[],
  message: string,
  cfg: { baseUrl: string; apiKey: string; model: string },
): Promise<string> {
  const messages = [
    { role: "system" as const, content: system },
    ...transcript.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user" as const, content: message },
  ];
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.3,
      messages,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`llm_failed:${res.status}:${body.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("llm_empty");
  return content;
}

export async function runBotSandboxChat(input: {
  resortId: string;
  message: string;
  transcript?: SandboxChatMessage[];
}): Promise<SandboxChatResult> {
  const resort = await getResortById(input.resortId);
  if (!resort) {
    throw Object.assign(new Error("resort_not_found"), { status: 404 });
  }
  const rates = await listActiveRateItems(resort.id);
  const { system, groundedSources } = buildBotSystemPrompt(resort, rates);
  const message = input.message.trim().slice(0, 2000);
  const cfg = llmConfigured();
  if (cfg) {
    try {
      const reply = await llmReply(
        system,
        input.transcript ?? [],
        message,
        cfg,
      );
      return { reply, groundedSources, mode: "llm" };
    } catch {
      // Fall through to local so Admin can still test.
    }
  }
  return {
    reply: localReply(resort, rates, message),
    groundedSources,
    mode: "local",
  };
}
