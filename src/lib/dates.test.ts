import { describe, expect, it } from "vitest";
import { formatStayRange } from "@/lib/dates";

describe("formatStayRange", () => {
  it("includes the year", () => {
    expect(formatStayRange("2026-12-02", "2026-12-04")).toMatch(/2026/);
    expect(formatStayRange("2026-12-02", "2026-12-04")).toContain("to");
  });

  it("shows both years when the stay crosses New Year", () => {
    const text = formatStayRange("2026-12-30", "2027-01-02");
    expect(text).toMatch(/2026/);
    expect(text).toMatch(/2027/);
  });
});
