import { describe, expect, it } from "vitest";
import {
  clientChargeCentavos,
  estimateTokens,
  providerCostCentavos,
} from "./bot-usage";

describe("bot usage math", () => {
  it("estimates tokens from text length", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("a".repeat(8))).toBe(2);
  });

  it("applies markup on provider cost", () => {
    expect(clientChargeCentavos(100, 1000)).toBe(110); // +10%
    expect(clientChargeCentavos(100, 0)).toBe(100);
  });

  it("computes provider cost from env defaults", () => {
    // 1M input tokens @ 1500 centavos/1M => 1500; here 1000 tokens => 2 ceil
    const cost = providerCostCentavos({
      promptTokens: 1_000_000,
      completionTokens: 0,
    });
    expect(cost).toBe(1500);
  });
});
