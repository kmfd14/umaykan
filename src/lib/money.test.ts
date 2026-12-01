import { describe, expect, it } from "vitest";
import { formatPhp, pesosToCentavos } from "./money";

describe("money", () => {
  it("converts pesos to centavos", () => {
    expect(pesosToCentavos(12000)).toBe(1_200_000);
    expect(pesosToCentavos(18.5)).toBe(1850);
  });

  it("formats PHP without decimals for whole pesos", () => {
    expect(formatPhp(1_800_000)).toMatch(/18,000/);
  });
});
