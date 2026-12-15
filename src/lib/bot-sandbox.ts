import {
  applyBotLanguagePreference,
  applyBotPrivacyConsent,
  applyBotTermsConsent,
  checkBotDraftAvailability,
  clearBotBookingFields,
  createBotSandboxHold,
  draftMaxBeds,
  enrichDraftFromTranscript,
  formatBotBookingSummary,
  formatCreatedHoldReply,
  formatMissingDraftReply,
  formatNextBookingStepReply,
  formatStayChoicesReply,
  formatTermsAcceptReply,
  draftHasBookingProgress,
  isBotBookingCancel,
  isBotBookingConfirm,
  isBotBookingDraftComplete,
  lastAssistantAskedBookingConfirm,
  lastAssistantAskedTermsAccept,
  messageLooksLikeBookingDetails,
  mergeBotBookingDraft,
  remainingUnitsForDraftDates,
  sessionBookingGatesReady,
  quoteBotDraft,
  resolveDraftStayLines,
  suggestOverCapacityOptions,
  type BotBookingDraft,
  type BotSandboxBookingResult,
} from "@/lib/bot-booking";
import { normalizeMessengerMarkup } from "@/lib/bot-message-format";
import { buildBotSystemPrompt, formatBotStayCapacity } from "@/lib/bot-prompt";
import { formatPhp } from "@/lib/money";
import { listActiveRateItems } from "@/lib/rates";
import { getResortById } from "@/lib/resorts";
import {
  estimateTokens,
  recordBotUsageEvent,
  type BotUsageEvent,
} from "@/lib/bot-usage";
import type { RateItem, Resort } from "@/lib/types";

export type SandboxChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type SandboxChatResult = {
  reply: string;
  groundedSources: string[];
  mode: "llm" | "local";
  usage: BotUsageEvent;
  draft: BotBookingDraft | null;
  booking: BotSandboxBookingResult | null;
};

const OFF_TOPIC =
  /election|president|politics|war|crypto|bitcoin|stock market|write code|python|javascript|recipe|weather in|who won|nba|football|movie|celebrity/i;

const BOOKING_TOPIC =
  /book|rate|price|peso|₱|pax|guest|check.?in|check.?out|deposit|gcash|pay|term|rule|faq|avail|vacanc|weekend|weekday|pool|villa|room|stay|night|cancel|location|address|how much|slot|date/i;

const GEMINI_OPENAI_BASE =
  "https://generativelanguage.googleapis.com/v1beta/openai";

function llmConfigured(): {
  baseUrl: string;
  apiKey: string;
  model: string;
} | null {
  // Google docs: GEMINI_API_KEY or GOOGLE_API_KEY (GOOGLE wins if both set).
  const apiKey =
    process.env.UMAYKAN_LLM_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (
    process.env.UMAYKAN_LLM_BASE_URL?.trim() || GEMINI_OPENAI_BASE
  ).replace(/\/$/, "");
  const isGeminiHost = /generativelanguage\.googleapis\.com/i.test(baseUrl);
  return {
    baseUrl,
    apiKey,
    model:
      process.env.UMAYKAN_LLM_MODEL?.trim() ||
      (isGeminiHost ? "gemini-2.5-flash" : "gpt-4o-mini"),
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
  if (
    !BOOKING_TOPIC.test(text) &&
    !/hi|hello|hey|good (morning|afternoon|evening)/i.test(text)
  ) {
    return `I stay on booking topics for ${resort.name}. Ask about weekday/weekend rates, capacity, deposits, or terms.`;
  }
  if (
    /hi|hello|hey|good (morning|afternoon|evening)/i.test(text) &&
    !BOOKING_TOPIC.test(text)
  ) {
    return `Hello! I can help you book ${resort.name}. Ask about rates, available dates, or how deposits work.`;
  }
  if (/rate|price|how much|peso|₱|weekday|weekend/i.test(text)) {
    if (rates.length === 0) {
      return `We have not published rates yet for ${resort.name}. The owner will confirm pricing shortly.`;
    }
    const lines = rates.map(
      (r) =>
        `${r.name}: weekday ${formatPhp(r.weekday_rate_centavos)}, weekend ${formatPhp(r.weekend_rate_centavos)} (${formatBotStayCapacity(r)})`,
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

type LlmResult = {
  content: string;
  promptTokens: number;
  completionTokens: number;
  model: string;
};

async function llmReply(
  system: string,
  transcript: SandboxChatMessage[],
  message: string,
  cfg: { baseUrl: string; apiKey: string; model: string },
): Promise<LlmResult> {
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
    model?: string;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
    };
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("llm_empty");
  const promptTokens =
    data.usage?.prompt_tokens ??
    estimateTokens(messages.map((m) => m.content).join("\n"));
  const completionTokens =
    data.usage?.completion_tokens ?? estimateTokens(content);
  return {
    content,
    promptTokens,
    completionTokens,
    model: data.model || cfg.model,
  };
}

async function recordTurnUsage(input: {
  resort: Resort;
  system: string;
  message: string;
  reply: string;
  mode: "llm" | "local";
  model: string;
  promptTokens?: number;
  completionTokens?: number;
}): Promise<BotUsageEvent> {
  const promptTokens =
    input.promptTokens ??
    estimateTokens(input.system) + estimateTokens(input.message);
  const completionTokens =
    input.completionTokens ?? estimateTokens(input.reply);
  return recordBotUsageEvent({
    resortId: input.resort.id,
    channel: "sandbox",
    mode: input.mode,
    model: input.model,
    promptTokens,
    completionTokens,
    markupBps: input.resort.bot_markup_bps ?? 1000,
    billable: true,
  });
}

export async function runBotSandboxChat(input: {
  resortId: string;
  message: string;
  transcript?: SandboxChatMessage[];
  pendingDraft?: BotBookingDraft | null;
}): Promise<SandboxChatResult> {
  const result = await runBotSandboxChatRaw(input);
  return {
    ...result,
    // Messenger (and this sandbox) use *bold*, not Markdown **bold**.
    reply: normalizeMessengerMarkup(result.reply),
  };
}

async function runBotSandboxChatRaw(input: {
  resortId: string;
  message: string;
  transcript?: SandboxChatMessage[];
  pendingDraft?: BotBookingDraft | null;
}): Promise<SandboxChatResult> {
  const resort = await getResortById(input.resortId);
  if (!resort) {
    throw Object.assign(new Error("resort_not_found"), { status: 404 });
  }
  const rates = await listActiveRateItems(resort.id);
  const message = input.message.trim().slice(0, 2000);
  const transcript = input.transcript ?? [];
  const draft = applyBotTermsConsent(
    enrichDraftFromTranscript(
      applyBotLanguagePreference(
        applyBotPrivacyConsent(
          mergeBotBookingDraft(input.pendingDraft, message, rates, transcript),
          message,
          transcript,
        ),
        message,
        transcript,
      ),
      transcript,
      rates,
    ),
    message,
    transcript,
  );
  const { system, groundedSources } = buildBotSystemPrompt(resort, rates, {
    privacyConfirmed: draft.privacy_confirmed,
    preferredLanguage: draft.preferred_language,
  });
  const remainingByStayId = await remainingUnitsForDraftDates(
    resort.id,
    draft,
    rates,
  );

  // Over capacity across selected stays — suggest adding another stay (dates last).
  if (
    (draft.rate_item_id || draft.stay_lines?.length) &&
    draft.guests_count != null &&
    draft.guests_count > 0
  ) {
    const lines = resolveDraftStayLines(draft, rates);
    const maxBeds = draftMaxBeds(draft, rates);
    if (lines.length && draft.guests_count > maxBeds) {
      const reply = await suggestOverCapacityOptions({
        resortId: resort.id,
        primary: lines[0].stay,
        guests: draft.guests_count,
        checkIn: draft.check_in || undefined,
        checkOut: draft.check_out || undefined,
        rates,
      });
      const usage = await recordTurnUsage({
        resort,
        system,
        message,
        reply,
        mode: "local",
        model: "local-booking",
      });
      return {
        reply,
        groundedSources: [...groundedSources, "rates"],
        mode: "local",
        usage,
        draft,
        booking: null,
      };
    }
  }

  // CANCEL drops the booking draft (keeps language / privacy).
  if (isBotBookingCancel(message) && draftHasBookingProgress(draft)) {
    const reply =
      "Okay — I cancelled this booking draft. Tell me when you want to start again.";
    const usage = await recordTurnUsage({
      resort,
      system,
      message,
      reply,
      mode: "local",
      model: "local-booking",
    });
    return {
      reply,
      groundedSources,
      mode: "local",
      usage,
      draft: clearBotBookingFields(draft),
      booking: null,
    };
  }

  // Keep language → privacy → fields in order whenever we already have booking progress
  // or the guest just sent a details dump / YES.
  const inBookingFlow =
    draftHasBookingProgress(draft) ||
    messageLooksLikeBookingDetails(message, transcript) ||
    isBotBookingConfirm(message);

  if (inBookingFlow && !sessionBookingGatesReady(draft)) {
    const reply = formatNextBookingStepReply(
      draft,
      rates,
      remainingByStayId,
    );
    const usage = await recordTurnUsage({
      resort,
      system,
      message,
      reply,
      mode: "local",
      model: "local-booking",
    });
    return {
      reply,
      groundedSources,
      mode: "local",
      usage,
      draft,
      booking: null,
    };
  }

  // YES on draft summary (with T&C link) or standalone terms prompt → create hold.
  if (isBotBookingConfirm(message)) {
    const confirmingSummary = lastAssistantAskedBookingConfirm(transcript);
    const confirmingTerms = lastAssistantAskedTermsAccept(transcript);
    const readyToHold =
      isBotBookingDraftComplete(draft) &&
      sessionBookingGatesReady(draft) &&
      draft.terms_confirmed &&
      (confirmingTerms || confirmingSummary);

    if (
      confirmingSummary &&
      isBotBookingDraftComplete(draft) &&
      !draft.terms_confirmed
    ) {
      // Summary missing T&C link (legacy) — send standalone terms prompt.
      const reply = formatTermsAcceptReply(resort);
      const usage = await recordTurnUsage({
        resort,
        system,
        message,
        reply,
        mode: "local",
        model: "local-booking",
      });
      return {
        reply,
        groundedSources: [...groundedSources, "terms"],
        mode: "local",
        usage,
        draft,
        booking: null,
      };
    }

    if (readyToHold) {
      try {
        const booking = await createBotSandboxHold(resort, draft, rates);
        const reply = formatCreatedHoldReply(booking);
        const usage = await recordTurnUsage({
          resort,
          system,
          message,
          reply,
          mode: "local",
          model: "local-booking",
        });
        return {
          reply,
          groundedSources: [...groundedSources, "booking"],
          mode: "local",
          usage,
          draft: clearBotBookingFields(draft),
          booking,
        };
      } catch (e) {
        const reply =
          e instanceof Error
            ? e.message
            : "Could not create the hold. Try other dates or details.";
        const usage = await recordTurnUsage({
          resort,
          system,
          message,
          reply,
          mode: "local",
          model: "local-booking",
        });
        return {
          reply,
          groundedSources,
          mode: "local",
          usage,
          draft,
          booking: null,
        };
      }
    }

    if (!isBotBookingDraftComplete(draft)) {
      const reply = formatMissingDraftReply(
        draft,
        rates,
        remainingByStayId,
      );
      const usage = await recordTurnUsage({
        resort,
        system,
        message,
        reply,
        mode: "local",
        model: "local-booking",
      });
      return {
        reply,
        groundedSources,
        mode: "local",
        usage,
        draft,
        booking: null,
      };
    }
    // Complete draft + YES that wasn't on the summary → show official summary below.
  }

  // Packed details / date proposals: ask only for what is still missing, with
  // live remaining (Reserved + Confirmed). Never let the LLM invent stock.
  if (
    messageLooksLikeBookingDetails(message, transcript) &&
    !isBotBookingDraftComplete(draft)
  ) {
    const reply = formatMissingDraftReply(
      draft,
      rates,
      remainingByStayId,
    );
    const usage = await recordTurnUsage({
      resort,
      system,
      message,
      reply,
      mode: "local",
      model: "local-booking",
    });
    return {
      reply,
      groundedSources: remainingByStayId
        ? [...groundedSources, "rates"]
        : groundedSources,
      mode: "local",
      usage,
      draft,
      booking: null,
    };
  }

  // Complete draft → grounded summary + ask YES (skip free-form LLM).
  if (isBotBookingDraftComplete(draft)) {
    const lines = resolveDraftStayLines(draft, rates);
    if (!lines.length) {
      const reply = formatStayChoicesReply(
        draft,
        rates,
        remainingByStayId,
      );
      const usage = await recordTurnUsage({
        resort,
        system,
        message,
        reply,
        mode: "local",
        model: "local-booking",
      });
      return {
        reply,
        groundedSources: [...groundedSources, "rates"],
        mode: "local",
        usage,
        draft,
        booking: null,
      };
    }
    const avail = await checkBotDraftAvailability(resort.id, draft, rates);
    if (!avail.ok) {
      const reply = avail.reason;
      const usage = await recordTurnUsage({
        resort,
        system,
        message,
        reply,
        mode: "local",
        model: "local-booking",
      });
      return {
        reply,
        groundedSources,
        mode: "local",
        usage,
        draft,
        booking: null,
      };
    }
    const quote = quoteBotDraft(draft, lines);
    const reply = formatBotBookingSummary(
      draft,
      quote,
      resort.payment_instructions,
      resort,
    );
    const usage = await recordTurnUsage({
      resort,
      system,
      message,
      reply,
      mode: "local",
      model: "local-booking",
    });
    return {
      reply,
      groundedSources: [...groundedSources, "booking-draft"],
      mode: "local",
      usage,
      draft,
      booking: null,
    };
  }

  let reply: string;
  let mode: "llm" | "local" = "local";
  let promptTokens = 0;
  let completionTokens = 0;
  let model = "local-heuristic";
  const cfg = llmConfigured();

  if (cfg) {
    try {
      const llm = await llmReply(
        system,
        transcript,
        message,
        cfg,
      );
      reply = llm.content;
      mode = "llm";
      promptTokens = llm.promptTokens;
      completionTokens = llm.completionTokens;
      model = llm.model;
    } catch {
      reply = localReply(resort, rates, message);
      promptTokens = estimateTokens(system) + estimateTokens(message);
      completionTokens = estimateTokens(reply);
      model = "local-heuristic";
    }
  } else {
    reply = localReply(resort, rates, message);
    promptTokens = estimateTokens(system) + estimateTokens(message);
    completionTokens = estimateTokens(reply);
  }

  const usage = await recordBotUsageEvent({
    resortId: resort.id,
    channel: "sandbox",
    mode,
    model,
    promptTokens,
    completionTokens: estimateTokens(reply),
    markupBps: resort.bot_markup_bps ?? 1000,
    billable: true,
  });

  return {
    reply,
    groundedSources,
    mode,
    usage,
    draft,
    booking: null,
  };
}

export type { BotBookingDraft, BotSandboxBookingResult };
