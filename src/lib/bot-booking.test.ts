import { describe, expect, it } from "vitest";
import {
  draftMissingFields,
  emptyBotBookingDraft,
  isBotBookingConfirm,
  isWeekendStay,
  mergeBotBookingDraft,
  quoteBotStayDraft,
} from "./bot-booking";
import type { RateItem } from "./types";

const villa: RateItem = {
  id: "rate_villa",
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
};

describe("isBotBookingConfirm", () => {
  it("accepts YES / CONFIRM / OO / SIGE", () => {
    expect(isBotBookingConfirm("YES")).toBe(true);
    expect(isBotBookingConfirm("yes!")).toBe(true);
    expect(isBotBookingConfirm("CONFIRM")).toBe(true);
    expect(isBotBookingConfirm("oo")).toBe(true);
    expect(isBotBookingConfirm("sige")).toBe(true);
    expect(isBotBookingConfirm("maybe")).toBe(false);
    expect(isBotBookingConfirm("yes please book")).toBe(false);
  });
});

describe("mergeBotBookingDraft", () => {
  it("merges ISO dates, pax, phone, name, and stay", () => {
    let draft = emptyBotBookingDraft();
    draft = mergeBotBookingDraft(
      draft,
      "I'd like Whole villa from 2026-08-10 to 2026-08-12 for 4 pax",
      [villa],
    );
    expect(draft.check_in).toBe("2026-08-10");
    expect(draft.check_out).toBe("2026-08-12");
    expect(draft.guests_count).toBe(4);
    expect(draft.rate_item_id).toBe("rate_villa");
    expect(draft.unit_label).toBe("Whole villa");

    draft = mergeBotBookingDraft(
      draft,
      "My name is Ana Reyes, mobile 09171234567",
      [villa],
    );
    expect(draft.guest_name).toBe("Ana Reyes");
    expect(draft.guest_phone).toBe("+639171234567");
  });

  it("does not clear fields on confirm-only messages", () => {
    const prev = mergeBotBookingDraft(
      null,
      "Book Whole villa 2026-09-01 2026-09-03 2 guests. Name: Ben Cruz. 09180001111",
      [villa],
    );
    const next = mergeBotBookingDraft(prev, "YES", [villa]);
    expect(next).toEqual(prev);
  });
});

describe("draftMissingFields", () => {
  it("lists required gaps", () => {
    expect(draftMissingFields(emptyBotBookingDraft())).toEqual([
      "guest name",
      "phone",
      "check-in",
      "check-out",
      "guest count",
      "stay",
    ]);
  });
});

describe("quoteBotStayDraft", () => {
  it("uses weekday rate and half deposit", () => {
    // Mon–Tue in Manila (no Fri/Sat nights)
    const quote = quoteBotStayDraft(
      {
        ...emptyBotBookingDraft(),
        check_in: "2026-08-10",
        check_out: "2026-08-12",
        rate_item_id: villa.id,
      },
      villa,
    );
    expect(isWeekendStay("2026-08-10", "2026-08-12")).toBe(false);
    expect(quote.nights).toBe(2);
    expect(quote.weekend).toBe(false);
    expect(quote.total_centavos).toBe(1_800_000);
    expect(quote.deposit_centavos).toBe(900_000);
  });

  it("uses weekend rate when stay touches Fri/Sat", () => {
    // Fri–Sun
    const quote = quoteBotStayDraft(
      {
        ...emptyBotBookingDraft(),
        check_in: "2026-08-14",
        check_out: "2026-08-16",
        rate_item_id: villa.id,
      },
      villa,
    );
    expect(quote.weekend).toBe(true);
    expect(quote.total_centavos).toBe(2_400_000);
    expect(quote.deposit_centavos).toBe(1_200_000);
  });
});
