import { describe, expect, it } from "vitest";
import { assertValidSlug } from "./slugs";

describe("assertValidSlug", () => {
  it("accepts silong-private-pool", () => {
    expect(assertValidSlug("silong-private-pool")).toBe("silong-private-pool");
  });

  it("rejects reserved admin", () => {
    expect(() => assertValidSlug("admin")).toThrow(/reserved/i);
  });

  it("rejects uppercase", () => {
    expect(() => assertValidSlug("Silong")).toThrow();
  });
});
