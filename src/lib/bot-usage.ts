import { nanoid } from "nanoid";
import { sql } from "@/lib/db";

export type BotUsageChannel = "sandbox" | "make" | "messenger";
export type BotUsageMode = "llm" | "local";

export type BotUsageEvent = {
  id: string;
  resort_id: string;
  channel: BotUsageChannel;
  mode: BotUsageMode;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  provider_cost_centavos: number;
  markup_bps: number;
  client_charge_centavos: number;
  billable: boolean;
  created_at: string;
};

export type BotUsageSummary = {
  events: number;
  prompt_tokens: number;
  completion_tokens: number;
  provider_cost_centavos: number;
  client_charge_centavos: number;
  recent: BotUsageEvent[];
};

/** Rough token estimate when the provider omits usage (local heuristic too). */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

/** PHP centavos per 1M tokens. Defaults ~₱15 input / ₱60 output per 1M. */
export function providerCostCentavos(input: {
  promptTokens: number;
  completionTokens: number;
}): number {
  const inputPer1m = envInt("UMAYKAN_LLM_INPUT_PHP_CENTAVOS_PER_1M", 1500);
  const outputPer1m = envInt("UMAYKAN_LLM_OUTPUT_PHP_CENTAVOS_PER_1M", 6000);
  const prompt = Math.max(0, input.promptTokens);
  const completion = Math.max(0, input.completionTokens);
  const micros =
    prompt * inputPer1m + completion * outputPer1m; /* centavos * tokens */
  return Math.ceil(micros / 1_000_000);
}

export function clientChargeCentavos(
  providerCostCentavos: number,
  markupBps: number,
): number {
  const bps = Math.max(0, Math.min(10000, Math.round(markupBps)));
  return Math.ceil((providerCostCentavos * (10000 + bps)) / 10000);
}

export async function recordBotUsageEvent(input: {
  resortId: string;
  channel: BotUsageChannel;
  mode: BotUsageMode;
  model?: string;
  promptTokens: number;
  completionTokens: number;
  markupBps: number;
  billable?: boolean;
}): Promise<BotUsageEvent> {
  const provider = providerCostCentavos({
    promptTokens: input.promptTokens,
    completionTokens: input.completionTokens,
  });
  const markupBps = Math.max(0, Math.min(10000, Math.round(input.markupBps)));
  const billable = input.billable !== false;
  const charge = billable
    ? clientChargeCentavos(provider, markupBps)
    : 0;
  const id = `botuse_${nanoid(10)}`;
  await sql(
    `insert into bot_usage_events (
      id, resort_id, channel, mode, model,
      prompt_tokens, completion_tokens,
      provider_cost_centavos, markup_bps, client_charge_centavos, billable
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      id,
      input.resortId,
      input.channel,
      input.mode,
      input.model ?? "",
      Math.max(0, Math.round(input.promptTokens)),
      Math.max(0, Math.round(input.completionTokens)),
      provider,
      markupBps,
      charge,
      billable,
    ],
  );
  const rows = await sql<BotUsageEvent>(
    `select id, resort_id, channel, mode, model,
            prompt_tokens, completion_tokens,
            provider_cost_centavos, markup_bps, client_charge_centavos,
            billable, created_at
     from bot_usage_events where id = $1`,
    [id],
  );
  return rows[0]!;
}

export async function getBotUsageSummary(
  resortId: string,
): Promise<BotUsageSummary> {
  const [agg, recent] = await Promise.all([
    sql<{
      events: string | number;
      prompt_tokens: string | number;
      completion_tokens: string | number;
      provider_cost_centavos: string | number;
      client_charge_centavos: string | number;
    }>(
      `select count(*)::int as events,
              coalesce(sum(prompt_tokens), 0)::int as prompt_tokens,
              coalesce(sum(completion_tokens), 0)::int as completion_tokens,
              coalesce(sum(provider_cost_centavos), 0)::int as provider_cost_centavos,
              coalesce(sum(client_charge_centavos) filter (where billable), 0)::int as client_charge_centavos
       from bot_usage_events
       where resort_id = $1`,
      [resortId],
    ),
    sql<BotUsageEvent>(
      `select id, resort_id, channel, mode, model,
              prompt_tokens, completion_tokens,
              provider_cost_centavos, markup_bps, client_charge_centavos,
              billable, created_at
       from bot_usage_events
       where resort_id = $1
       order by created_at desc
       limit 10`,
      [resortId],
    ),
  ]);
  const row = agg[0];
  return {
    events: Number(row?.events ?? 0),
    prompt_tokens: Number(row?.prompt_tokens ?? 0),
    completion_tokens: Number(row?.completion_tokens ?? 0),
    provider_cost_centavos: Number(row?.provider_cost_centavos ?? 0),
    client_charge_centavos: Number(row?.client_charge_centavos ?? 0),
    recent,
  };
}
