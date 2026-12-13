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

    const off = await runBotSandboxChat({
      resortId: DEMO_RESORT_ID,
      message: "Who won the election?",
    });
    expect(off.mode).toBe("local");
    expect(off.reply).toMatch(/booking|rates|dates|deposits|house rules/i);
  }, 20_000);
});
