import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses } from "./booking-status";

describe("canTransition", () => {
  it("keeps inquiry holds on the deposit confirmation path", () => {
    expect(canTransition("inquiry", "reserved")).toBe(false);
    expect(canTransition("inquiry", "cancelled")).toBe(true);
    expect(nextStatuses("inquiry")).toEqual(["cancelled"]);
  });

  it("allows the next board step after a deposit is recorded", () => {
    expect(canTransition("reserved", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "checked_in")).toBe(true);
    expect(canTransition("checked_in", "checked_out")).toBe(true);
  });

  it("blocks skipping ahead and restoring cancelled stays", () => {
    expect(canTransition("reserved", "checked_in")).toBe(false);
    expect(canTransition("cancelled", "inquiry")).toBe(false);
  });
});
