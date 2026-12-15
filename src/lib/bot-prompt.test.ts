import { describe, expect, it } from "vitest";
import {
  BOT_GUARDRAILS,
  buildBotSystemPrompt,
  formatBotStayCapacity,
} from "./bot-prompt";
import type { RateItem, Resort } from "./types";

const resort = {
  id: "resort_test",
  name: "Test Pool",
  location_label: "Batangas",
  bot_name: "Ana",
  bot_personality: "Warm and short.",
  bot_presentation_notes: "Mention the pool.",
  bot_faq: "Q: Check-in?\nA: 2 PM",
  bot_scope_notes: "No day tours.",
  bot_markup_bps: 1000,
  terms_and_conditions: "No smoking.",
  payment_instructions: "GCash only.",
  bot_api_key_hash: "",
  webhook_secret_hash: "",
  tagline: "",
  description: "",
  hero_support: "",
  about_extra: "",
  site_facts: [],
  site_amenities: [],
  region_code: "",
  region_name: "",
  province_code: "",
  province_name: "",
  city_code: "",
  city_name: "",
  barangay_code: "",
  barangay_name: "",
  street_address: "",
  facebook_url: "",
  contact_phone: "",
  hero_image_url: "",
  currency: "PHP",
  timezone: "Asia/Manila",
  owner_sub: "",
  owner_user_id: null,
  slug: "test-pool",
  active: true,
  created_at: new Date().toISOString(),
} as Resort;

const rates: RateItem[] = [
  {
    id: "rate_1",
    resort_id: "resort_test",
    name: "Whole villa",
    description: "Private pool",
    capacity: 12,
    area_sqm: 180,
    units_count: 1,
    extra_pax_max: 0,
    extra_pax_fee_centavos: 0,
    extra_bed_addon_id: null,
    weekday_rate_centavos: 900_000,
    weekend_rate_centavos: 1_200_000,
    active: true,
    sort_order: 1,
    kind: "stay",
    unit_type: "villa",
    deleted_at: null,
  },
];

describe("buildBotSystemPrompt", () => {
  it("includes booking guardrails and live rates", () => {
    const { system, groundedSources } = buildBotSystemPrompt(resort, rates);
    expect(system).toContain("You are Ana, the booking assistant for Test Pool");
    expect(system).toContain(BOT_GUARDRAILS.slice(0, 40));
    expect(system).toContain("Whole villa");
    expect(system).toContain("max 12 pax");
    expect(system).toContain("₱9,000");
    expect(system).toMatch(/Never invent extra beds/);
    expect(system).toMatch(/reply YES/i);
    expect(system).toMatch(/\*this\*/);
    expect(system).toMatch(/\*\*double asterisks\*\*/);
    expect(system).not.toMatch(/Still need:/);
    expect(system).not.toMatch(/Never invent a hold, booking number/);
    expect(system).toMatch(/any order or format/);
    expect(system).toContain("Privacy consent: NOT confirmed yet");
    expect(system).toContain("Language preference: NOT set");
    expect(groundedSources).toEqual(
      expect.arrayContaining([
        "guardrails",
        "rates",
        "name",
        "faq",
        "terms",
        "privacy",
        "language",
      ]),
    );
  });

  it("falls back when assistant name is blank", () => {
    const { system, groundedSources } = buildBotSystemPrompt(
      { ...resort, bot_name: "" },
      rates,
    );
    expect(system).toContain("You are the booking assistant for Test Pool");
    expect(system).not.toContain("You are Ana");
    expect(groundedSources).not.toContain("name");
  });

  it("marks privacy confirmed for the model when the draft flag is set", () => {
    const { system } = buildBotSystemPrompt(resort, rates, {
      privacyConfirmed: true,
    });
    expect(system).toContain("Privacy consent: CONFIRMED");
    expect(system).not.toContain("NOT confirmed yet");
  });

  it("locks reply language when preferredLanguage is set", () => {
    const en = buildBotSystemPrompt(resort, rates, {
      preferredLanguage: "en",
    });
    expect(en.system).toContain("Language preference: English");
    const fil = buildBotSystemPrompt(resort, rates, {
      preferredLanguage: "fil",
    });
    expect(fil.system).toContain("Language preference: Filipino");
  });

  it("exposes base + extra-pax hard max on live rates", () => {
    const withExtras: RateItem = {
      ...rates[0],
      capacity: 12,
      extra_pax_max: 4,
      extra_pax_fee_centavos: 50_000,
    };
    expect(formatBotStayCapacity(withExtras)).toContain("hard max 16 pax");
    expect(formatBotStayCapacity(withExtras)).toContain("+4 extra");
    const { system } = buildBotSystemPrompt(resort, [withExtras]);
    expect(system).toContain("hard max 16 pax");
    expect(system).toContain("₱500");
  });
});
