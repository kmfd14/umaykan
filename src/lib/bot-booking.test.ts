import { describe, expect, it } from "vitest";
import {
  applyBotLanguagePreference,
  applyBotPrivacyConsent,
  buildOverCapacitySuggestion,
  clearBotBookingFields,
  detectPreferredLanguage,
  draftMissingFields,
  emptyBotBookingDraft,
  isBotBookingConfirm,
  messageConfirmsPrivacy,
  isWeekendStay,
  mergeBotBookingDraft,
  enrichDraftFromTranscript,
  extractGuestName,
  extractPartySize,
  formatMissingDraftReply,
  formatNextBookingStepReply,
  formatStayChoicesReply,
  isBotBookingDraftComplete,
  messageLooksLikeBookingDetails,
  parseLooseSingleDate,
  parseLooseStayDates,
  quoteBotStayDraft,
  sessionBookingGatesReady,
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

describe("privacy consent draft flag", () => {
  it("detects explicit privacy agreement", () => {
    expect(
      messageConfirmsPrivacy(
        "Yes, I am willing to provide my data for booking",
      ),
    ).toBe(true);
    expect(messageConfirmsPrivacy("What are your rates?")).toBe(false);
  });

  it("treats short YES as consent only after a privacy ask", () => {
    expect(messageConfirmsPrivacy("YES")).toBe(false);
    expect(
      messageConfirmsPrivacy("YES", [
        {
          role: "assistant",
          content:
            "For data privacy, are you willing to provide your details for booking?",
        },
      ]),
    ).toBe(true);
  });

  it("locks privacy_confirmed once set", () => {
    const draft = applyBotPrivacyConsent(
      emptyBotBookingDraft(),
      "YES",
      [
        {
          role: "assistant",
          content: "Data privacy: can we collect your booking details?",
        },
      ],
    );
    expect(draft.privacy_confirmed).toBe(true);
    const again = applyBotPrivacyConsent(draft, "What time is check-in?");
    expect(again.privacy_confirmed).toBe(true);
  });
});

describe("language preference draft flag", () => {
  it("detects English and Filipino", () => {
    expect(detectPreferredLanguage("English please")).toBe("en");
    expect(detectPreferredLanguage("Filipino po")).toBe("fil");
    expect(detectPreferredLanguage("Tagalog")).toBe("fil");
    expect(detectPreferredLanguage("What are your rates?")).toBe(null);
  });

  it("accepts short replies after a language ask", () => {
    expect(
      detectPreferredLanguage("Filipino", [
        {
          role: "assistant",
          content: "Do you prefer English or Filipino?",
        },
      ]),
    ).toBe("fil");
  });

  it("can switch language mid-chat and clear booking fields keeps flags", () => {
    let draft = applyBotLanguagePreference(
      emptyBotBookingDraft(),
      "English",
      [
        {
          role: "assistant",
          content: "English or Filipino?",
        },
      ],
    );
    expect(draft.preferred_language).toBe("en");
    draft = applyBotLanguagePreference(draft, "Filipino please");
    expect(draft.preferred_language).toBe("fil");
    draft = { ...draft, privacy_confirmed: true, guest_name: "Ana" };
    const cleared = clearBotBookingFields(draft);
    expect(cleared.guest_name).toBe("");
    expect(cleared.preferred_language).toBe("fil");
    expect(cleared.privacy_confirmed).toBe(true);
  });
});

describe("parseLooseStayDates", () => {
  it("parses December 20 to 21 with current Manila year", () => {
    const parsed = parseLooseStayDates("December 20 to 21 for 18 guests");
    expect(parsed).not.toBeNull();
    expect(parsed!.check_in.endsWith("-12-20")).toBe(true);
    expect(parsed!.check_out.endsWith("-12-21")).toBe(true);
  });

  it("parses December 20-21 without spaces around the dash", () => {
    const parsed = parseLooseStayDates(
      "Juan Dela Cruz, 09761122334, December 20-21",
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.check_in.endsWith("-12-20")).toBe(true);
    expect(parsed!.check_out.endsWith("-12-21")).toBe(true);
  });
});

describe("free-form guest details", () => {
  it("extracts name from a comma list with phone and dates", () => {
    expect(
      extractGuestName("Juan Dela Cruz, 09761122334, December 20-21"),
    ).toBe("Juan Dela Cruz");
  });

  it("rejects amenity phrases as guest names", () => {
    expect(extractGuestName("grill-ready yard")).toBeNull();
    expect(
      extractGuestName(
        "Private pool\nGrill-ready yard\nWhole-house kitchen",
      ),
    ).toBeNull();
    const scrubbed = enrichDraftFromTranscript(
      { ...emptyBotBookingDraft(), guest_name: "grill-ready yard" },
      [
        {
          role: "assistant",
          content: "Amenity: grill-ready yard and private pool",
        },
        { role: "user", content: "09761122334, December 20-21" },
      ],
      [villa],
    );
    expect(scrubbed.guest_name).toBe("");
  });

  it("does not invent party size from capacity copy like up to 16 pax", () => {
    expect(extractPartySize("Whole villa (up to 16 pax)")).toBeNull();
    expect(extractPartySize("for 18 guests")).toBe(18);
    expect(extractPartySize("18 pax")).toBe(18);
  });

  it("accepts a bare number when the bot just asked for guest count", () => {
    const asked = [
      {
        role: "assistant" as const,
        content: "Got it — please send how many guests next.",
      },
    ];
    expect(extractPartySize("4", asked)).toBe(4);
    expect(extractPartySize("4", [])).toBe(4);
    const draft = mergeBotBookingDraft(
      {
        ...emptyBotBookingDraft(),
        guest_name: "KM Decena",
        guest_phone: "+639761122334",
        check_in: "2026-12-23",
        check_out: "2026-12-25",
        privacy_confirmed: true,
        preferred_language: "en",
      },
      "4",
      [villa],
      [
        ...asked,
        { role: "user", content: "4" },
      ],
    );
    expect(draft.guests_count).toBe(4);
    expect(draft.rate_item_id).toBe("");
  });

  it("marks fully booked stays when remaining map is provided", () => {
    const remaining = new Map([[villa.id, 0]]);
    const reply = formatStayChoicesReply(
      {
        ...emptyBotBookingDraft(),
        guests_count: 4,
        check_in: "2026-12-19",
        check_out: "2026-12-21",
      },
      [villa],
      remaining,
    );
    expect(reply).toMatch(/fully booked|Nothing is free/i);
    expect(reply).not.toMatch(/group of 44/i);
  });

  it("does not fill stay or pax from the published-stays menu when guest only sends a name", () => {
    const aVilla: RateItem = {
      ...villa,
      id: "rate_a",
      name: "A Villa",
      capacity: 4,
      extra_pax_max: 1,
    };
    const draft = enrichDraftFromTranscript(
      {
        ...emptyBotBookingDraft(),
        guest_phone: "+639761122334",
        check_in: "2026-12-23",
        check_out: "2026-12-25",
        privacy_confirmed: true,
        preferred_language: "en",
      },
      [
        {
          role: "assistant",
          content: `Thanks. I still need your full name, your mobile number, and how many guests.

Here are the published stays:
• Whole villa (up to 16 pax)
• A Villa (up to 5 pax)

How many guests are staying, and which of these would you like?`,
        },
        { role: "user", content: "KM Decena" },
      ],
      [villa, aVilla],
    );
    expect(draft.guest_name).toBe("KM Decena");
    expect(draft.guests_count).toBeNull();
    expect(draft.rate_item_id).toBe("");
    expect(draft.stay_lines).toEqual([]);
  });

  it("rejects chat openers like hello english as guest names", () => {
    expect(extractGuestName("hello english")).toBeNull();
    expect(extractGuestName("Hello")).toBeNull();
    expect(extractGuestName("English")).toBeNull();
    const fromChat = enrichDraftFromTranscript(
      emptyBotBookingDraft(),
      [
        { role: "user", content: "hello" },
        { role: "assistant", content: "Hi! English or Filipino?" },
        { role: "user", content: "english" },
        { role: "assistant", content: "Thanks." },
        {
          role: "user",
          content: "Juan Dela Cruz, 09761122334, December 20-21",
        },
      ],
      [villa],
    );
    expect(fromChat.guest_name).toBe("Juan Dela Cruz");
  });

  it("merges free-form name phone dates in one message", () => {
    const draft = mergeBotBookingDraft(
      {
        ...emptyBotBookingDraft(),
        guests_count: 18,
        rate_item_id: villa.id,
        unit_label: "Whole villa",
        stay_lines: [{ id: villa.id, quantity: 1 }],
      },
      "Juan Dela Cruz, 09761122334, December 20-21",
      [villa],
    );
    expect(draft.guest_name).toBe("Juan Dela Cruz");
    expect(draft.guest_phone).toBe("+639761122334");
    expect(draft.check_in.endsWith("-12-20")).toBe(true);
    expect(draft.check_out.endsWith("-12-21")).toBe(true);
    expect(draft.rate_item_id).toBe(villa.id);
  });

  it("recovers stay names from earlier assistant turns", () => {
    const draft = enrichDraftFromTranscript(
      emptyBotBookingDraft(),
      [
        {
          role: "assistant",
          content:
            "Stay: Whole Villa (16 pax max) + Villa A for 18 guests",
        },
      ],
      [
        villa,
        {
          ...villa,
          id: "rate_a",
          name: "A Villa",
          capacity: 4,
          extra_pax_max: 1,
        },
      ],
    );
    expect(draft.stay_lines.map((l) => l.id).sort()).toEqual(
      ["rate_a", "rate_villa"].sort(),
    );
  });

  it("recovers a full draft from an LLM-style summary before YES", () => {
    const aVilla: RateItem = {
      ...villa,
      id: "rate_a",
      name: "A Villa",
      capacity: 4,
      extra_pax_max: 1,
    };
    const free = "Juan Dela Cruz, 09761122334, December 20-21";
    const partial = mergeBotBookingDraft(
      { ...emptyBotBookingDraft(), guests_count: 18, privacy_confirmed: true },
      free,
      [villa, aVilla],
    );
    expect(partial.guest_name).toBe("Juan Dela Cruz");
    expect(draftMissingFields(partial)).toContain("stay");

    const summary = `Thank you! Here is the summary of your booking:
• Guest Name: Juan Dela Cruz
• Phone: 09761122334
• Check-in: December 20, 2026
• Check-out: December 21, 2026
• Stay: Whole Villa (16 pax max) + Villa A
• Total Guests: 18 guests`;

    const onYes = enrichDraftFromTranscript(
      mergeBotBookingDraft(partial, "YES", [villa, aVilla]),
      [
        { role: "user", content: free },
        { role: "assistant", content: summary },
        { role: "user", content: "YES" },
      ],
      [villa, aVilla],
    );
    expect(isBotBookingDraftComplete(onYes)).toBe(true);
    expect(onYes.guest_name).toBe("Juan Dela Cruz");
    expect(onYes.check_in).toBe("2026-12-20");
    expect(onYes.check_out).toBe("2026-12-21");
    expect(onYes.stay_lines.map((l) => l.id).sort()).toEqual(
      ["rate_a", "rate_villa"].sort(),
    );
  });

  it("detects free-form booking detail messages", () => {
    expect(
      messageLooksLikeBookingDetails(
        "Juan Dela Cruz, 09761122334, December 20-21",
      ),
    ).toBe(true);
    expect(messageLooksLikeBookingDetails("YES")).toBe(false);
    // Date-only follow-ups must hit local inventory (not the LLM).
    expect(messageLooksLikeBookingDetails("How about Dec 23-25?")).toBe(
      true,
    );
    expect(
      messageLooksLikeBookingDetails("2026-12-23 to 2026-12-25"),
    ).toBe(true);
  });

  it("clears stay pick when the guest changes dates", () => {
    const draft = mergeBotBookingDraft(
      {
        ...emptyBotBookingDraft(),
        guest_name: "Ben Ong",
        guest_phone: "+639171234567",
        check_in: "2026-12-19",
        check_out: "2026-12-21",
        guests_count: 4,
        rate_item_id: villa.id,
        unit_label: villa.name,
        stay_lines: [{ id: villa.id, quantity: 1 }],
        privacy_confirmed: true,
        preferred_language: "en",
      },
      "How about Dec 23-25?",
      [villa],
    );
    expect(draft.check_in).toBe("2026-12-23");
    expect(draft.check_out).toBe("2026-12-25");
    expect(draft.rate_item_id).toBe("");
    expect(draft.stay_lines).toEqual([]);
  });

  it("does not offer a reserved stay as available when remaining is 0", () => {
    const aVilla: RateItem = {
      ...villa,
      id: "rate_a",
      name: "A Villa",
      capacity: 4,
      extra_pax_max: 1,
    };
    const remaining = new Map([
      [villa.id, 0],
      [aVilla.id, 1],
    ]);
    const reply = formatStayChoicesReply(
      {
        ...emptyBotBookingDraft(),
        guests_count: 4,
        check_in: "2026-12-23",
        check_out: "2026-12-25",
      },
      [villa, aVilla],
      remaining,
    );
    expect(reply).toMatch(/A Villa/i);
    expect(reply).not.toMatch(/Whole villa.*free/i);
    expect(reply).toMatch(/A Villa.*free|fits/i);
  });

  it("asks for missing fields in plain language", () => {
    const reply = formatMissingDraftReply(
      {
        ...emptyBotBookingDraft(),
        guest_phone: "+639761122334",
        check_in: "2026-12-20",
        check_out: "2026-12-21",
        guests_count: 18,
      },
      [villa],
    );
    expect(reply).toMatch(/full name/i);
    expect(reply).toMatch(/Whole villa/);
    expect(reply).not.toMatch(/invent/i);
    expect(reply).not.toMatch(/booking number/i);
    expect(reply).not.toMatch(/which room or villa \(you can name/i);
  });

  it("offers published stays instead of asking guests to invent names", () => {
    const aVilla: RateItem = {
      ...villa,
      id: "rate_a",
      name: "A Villa",
      capacity: 4,
      extra_pax_max: 1,
    };
    const reply = formatStayChoicesReply(
      { ...emptyBotBookingDraft(), guests_count: 4, privacy_confirmed: true },
      [villa, aVilla],
    );
    expect(reply).toMatch(/stays fit/i);
    expect(reply).toMatch(/Whole villa/);
    expect(reply).toMatch(/A Villa/);
    expect(reply).not.toMatch(/name more than one/i);

    const onlyStay = formatMissingDraftReply(
      {
        ...emptyBotBookingDraft(),
        guest_name: "Juan",
        guest_phone: "+639761122334",
        check_in: "2026-12-20",
        check_out: "2026-12-21",
        guests_count: 4,
        privacy_confirmed: true,
        preferred_language: "en",
      },
      [villa, aVilla],
    );
    expect(onlyStay).toMatch(/Whole villa/);
    expect(onlyStay).not.toMatch(/please send which room/i);
  });

  it("asks language then privacy before booking fields", () => {
    const empty = emptyBotBookingDraft();
    expect(formatNextBookingStepReply(empty, [villa])).toMatch(
      /English or Filipino/i,
    );
    expect(sessionBookingGatesReady(empty)).toBe(false);

    const withLang = { ...empty, preferred_language: "en" as const };
    expect(formatNextBookingStepReply(withLang, [villa])).toMatch(
      /agree to share/i,
    );

    const gated = {
      ...withLang,
      privacy_confirmed: true,
      guest_phone: "+639761122334",
      check_in: "2026-12-20",
      check_out: "2026-12-21",
      guests_count: 18,
    };
    expect(sessionBookingGatesReady(gated)).toBe(true);
    expect(formatNextBookingStepReply(gated, [villa])).toMatch(/full name/i);
  });

  it("parses a single month-name date", () => {
    expect(parseLooseSingleDate("December 20, 2026")).toBe("2026-12-20");
  });
});

describe("multi-stay merge", () => {
  const aVilla: RateItem = {
    ...villa,
    id: "rate_a",
    name: "A Villa",
    capacity: 4,
    extra_pax_max: 1,
  };

  it("merges Whole villa + A Villa into stay_lines", () => {
    const draft = mergeBotBookingDraft(
      null,
      "Book Whole villa + A Villa for 18 pax from 2026-12-20 to 2026-12-21. Name: Juan Cruz mobile 09171234567",
      [villa, aVilla],
    );
    expect(draft.stay_lines.map((l) => l.id).sort()).toEqual(
      ["rate_a", "rate_villa"].sort(),
    );
    expect(draft.guests_count).toBe(18);
    expect(draft.check_in).toBe("2026-12-20");
    expect(draft.guest_phone).toBe("+639171234567");
  });
});

describe("buildOverCapacitySuggestion", () => {
  const wholeVilla: RateItem = {
    ...villa,
    id: "rate_villa",
    name: "Whole villa",
    capacity: 12,
    extra_pax_max: 4,
  };
  const aVilla: RateItem = {
    ...villa,
    id: "rate_a",
    name: "A Villa",
    capacity: 4,
    extra_pax_max: 1,
    units_count: 1,
  };

  it("suggests an additional available stay before other dates", () => {
    const reply = buildOverCapacitySuggestion({
      primary: wholeVilla,
      guests: 18,
      checkIn: "2027-04-01",
      checkOut: "2027-04-03",
      availableOthers: [
        { stay: aVilla, remaining: 1, maxBeds: 5 },
      ],
    });
    expect(reply).toMatch(/A Villa/);
    expect(reply).toMatch(/add/i);
    expect(reply).not.toMatch(/Last resort: pick \*other dates\*/);
  });

  it("falls back to other dates when nothing else is free", () => {
    const reply = buildOverCapacitySuggestion({
      primary: wholeVilla,
      guests: 18,
      checkIn: "2027-04-01",
      checkOut: "2027-04-03",
      availableOthers: [],
    });
    expect(reply).toMatch(/Last resort/i);
    expect(reply).toMatch(/other dates/i);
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

  it("prices a Thursday-to-Saturday stay night by night", () => {
    const quote = quoteBotStayDraft(
      {
        ...emptyBotBookingDraft(),
        check_in: "2026-08-13",
        check_out: "2026-08-15",
        rate_item_id: villa.id,
      },
      villa,
    );
    expect(isWeekendStay("2026-08-13", "2026-08-15")).toBe(true);
    expect(quote.nights).toBe(2);
    expect(quote.total_centavos).toBe(900_000 + 1_200_000);
    expect(quote.deposit_centavos).toBe(1_050_000);
  });
});
