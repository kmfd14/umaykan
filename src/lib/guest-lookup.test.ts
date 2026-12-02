import { describe, expect, it } from "vitest";
import {
  generateBookingNumber,
  guestLastName,
  isValidBookingNumber,
  lastNamesMatch,
  normalizeBookingNumber,
} from "@/lib/guest-lookup";

describe("guest lookup helpers", () => {
  it("generates 8-character alphanumeric refs", () => {
    for (let i = 0; i < 20; i++) {
      const n = generateBookingNumber();
      expect(n).toHaveLength(8);
      expect(isValidBookingNumber(n)).toBe(true);
    }
  });

  it("normalizes booking numbers", () => {
    expect(normalizeBookingNumber(" a7-k3 m9q2 ")).toBe("A7K3M9Q2");
  });

  it("extracts last name", () => {
    expect(guestLastName("Mara Reyes")).toBe("reyes");
    expect(guestLastName("  Kara   Lim  ")).toBe("lim");
  });

  it("matches last names case-insensitively", () => {
    expect(lastNamesMatch("Mara Reyes", "reyes")).toBe(true);
    expect(lastNamesMatch("Mara Reyes", "REYES")).toBe(true);
    expect(lastNamesMatch("Mara Reyes", "Mara")).toBe(false);
  });
});
