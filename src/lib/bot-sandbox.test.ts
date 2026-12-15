import { describe, expect, it } from "vitest";
import { getBookingById } from "./bookings";
import { runBotSandboxChat } from "./bot-sandbox";
import { ensureSeeded, DEMO_RESORT_ID } from "./seed";

describe("runBotSandboxChat local mode", () => {
  it("answers rates and refuses off-topic", async () => {
    await ensureSeeded();
    const rate = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "What is the weekday rate?",
    });
    expect(rate.mode).toBe("local");
    expect(rate.reply.toLowerCase()).toMatch(/rate|₱|peso|publish/);
    expect(rate.usage.channel).toBe("sandbox");
    expect(rate.usage.billable).toBe(true);
    expect(rate.usage.client_charge_centavos).toBeGreaterThanOrEqual(0);

    const off = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "Who won the election?",
    });
    expect(off.mode).toBe("local");
    expect(off.reply).toMatch(/booking|rates|dates|deposits|house rules/i);
    expect(off.usage.id).toBeTruthy();
  }, 20_000);

  it("builds a draft then YES creates an inquiry hold with deposit reply", async () => {
    await ensureSeeded();
    // Far-future weekday stay — avoids seed inventory holds.
    const details =
      "Book Whole villa 2027-03-15 to 2027-03-17 for 4 pax. My name is Ana Reyes, 09171234567";

    const stepDetails = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: details,
    });
    expect(stepDetails.mode).toBe("local");
    expect(stepDetails.booking).toBeNull();
    expect(stepDetails.draft?.guest_name).toBe("Ana Reyes");
    expect(stepDetails.draft?.check_in).toBe("2027-03-15");
    expect(stepDetails.draft?.check_out).toBe("2027-03-17");
    expect(stepDetails.draft?.guests_count).toBe(4);
    expect(stepDetails.draft?.rate_item_id).toBeTruthy();
    expect(stepDetails.reply).toMatch(/English or Filipino/i);

    const stepLang = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "English",
      transcript: [
        { role: "user", content: details },
        { role: "assistant", content: stepDetails.reply },
      ],
      pendingDraft: stepDetails.draft,
    });
    expect(stepLang.draft?.preferred_language).toBe("en");
    expect(stepLang.reply).toMatch(/agree to share/i);

    const stepPrivacy = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "YES",
      transcript: [
        { role: "user", content: details },
        { role: "assistant", content: stepDetails.reply },
        { role: "user", content: "English" },
        { role: "assistant", content: stepLang.reply },
      ],
      pendingDraft: stepLang.draft,
    });
    expect(stepPrivacy.draft?.privacy_confirmed).toBe(true);
    expect(stepPrivacy.booking).toBeNull();
    expect(stepPrivacy.reply).toMatch(/Reply \*YES\* to confirm/i);
    expect(stepPrivacy.reply).toMatch(/Deposit due/i);
    expect(stepPrivacy.reply).toMatch(/Terms & Conditions/i);
    expect(stepPrivacy.reply).toMatch(/\/terms/);
    expect(stepPrivacy.reply).toMatch(/CANCEL/i);
    expect(stepPrivacy.reply).not.toMatch(/\*\*/);

    const stepHold = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "YES",
      transcript: [
        { role: "assistant", content: stepPrivacy.reply },
        { role: "user", content: "YES" },
      ],
      pendingDraft: stepPrivacy.draft,
    });
    expect(stepHold.booking).not.toBeNull();
    // Booking fields cleared; session flags (language/privacy) may remain.
    expect(stepHold.draft?.guest_name).toBe("");
    expect(stepHold.draft?.rate_item_id).toBe("");
    expect(stepHold.reply).toMatch(/Booking number/i);
    expect(stepHold.reply.toLowerCase()).toMatch(/deposit/);
    expect(stepHold.booking!.deposit_pesos).toBeGreaterThan(0);

    const saved = await getBookingById(stepHold.booking!.id);
    expect(saved).not.toBeNull();
    expect(saved!.status).toBe("inquiry");
    expect(saved!.source).toBe("bot_sandbox");
    expect(saved!.guest_name).toBe("Ana Reyes");
    expect(saved!.check_in).toBe("2027-03-15");
    expect(saved!.check_out).toBe("2027-03-17");
  }, 30_000);
});
