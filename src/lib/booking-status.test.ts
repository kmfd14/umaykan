import { describe, expect, it } from "vitest";
import { canTransition } from "./booking-status";

describe("canTransition", () => {
  it("allows moving along the active board", () => {
    expect(canTransition("inquiry", "reserved")).toBe(true);
    expect(canTransition("reserved", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "checked_in")).toBe(true);
  });

  it("allows cancel from active states but not restore", () => {
    expect(canTransition("reserved", "cancelled")).toBe(true);
    expect(canTransition("cancelled", "inquiry")).toBe(false);
  });
});
