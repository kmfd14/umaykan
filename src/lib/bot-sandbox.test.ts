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
    const step1 = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message:
        "Book Whole villa 2027-03-15 to 2027-03-17 for 4 pax. My name is Ana Reyes, 09171234567",
    });
    expect(step1.mode).toBe("local");
    expect(step1.booking).toBeNull();
    expect(step1.draft?.guest_name).toBe("Ana Reyes");
    expect(step1.draft?.check_in).toBe("2027-03-15");
    expect(step1.draft?.check_out).toBe("2027-03-17");
    expect(step1.draft?.guests_count).toBe(4);
    expect(step1.draft?.rate_item_id).toBeTruthy();
    expect(step1.reply).toMatch(/Reply \*YES\* to confirm/i);
    expect(step1.reply).toMatch(/Deposit due/i);
    expect(step1.reply).not.toMatch(/\*\*/);

    const step2 = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "YES",
      pendingDraft: step1.draft,
    });
    expect(step2.booking).not.toBeNull();
    expect(step2.draft).toBeNull();
    expect(step2.reply).toMatch(/Booking number/i);
    expect(step2.reply.toLowerCase()).toMatch(/deposit/);
    expect(step2.booking!.deposit_pesos).toBeGreaterThan(0);

    const saved = await getBookingById(step2.booking!.id);
    expect(saved).not.toBeNull();
    expect(saved!.status).toBe("inquiry");
    expect(saved!.source).toBe("bot_sandbox");
    expect(saved!.guest_name).toBe("Ana Reyes");
    expect(saved!.check_in).toBe("2027-03-15");
    expect(saved!.check_out).toBe("2027-03-17");
  }, 30_000);
});
