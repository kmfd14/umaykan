import { describe, expect, it } from "vitest";
import {
  guestLastName,
  lastNamesMatch,
  normalizeBookingNumber,
} from "@/lib/guest-lookup";

describe("guest lookup helpers", () => {
  it("normalizes booking numbers", () => {
    expect(normalizeBookingNumber(" bl-7k2m9q ")).toBe("BL7K2M9Q");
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
