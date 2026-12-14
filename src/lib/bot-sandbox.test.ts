import { describe, expect, it } from "vitest";
import { ensureSeeded, DEMO_RESORT_ID } from "./seed";
import { runBotSandboxChat } from "./bot-sandbox";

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
});
