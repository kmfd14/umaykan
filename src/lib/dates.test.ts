import { describe, expect, it } from "vitest";
import { asCalendarDateIso, formatStayRange } from "@/lib/dates";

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

describe("asCalendarDateIso", () => {
  it("keeps YYYY-MM-DD strings", () => {
    expect(asCalendarDateIso("2026-12-20")).toBe("2026-12-20");
    expect(asCalendarDateIso("2026-12-20T00:00:00.000Z")).toBe("2026-12-20");
  });

  it("does not shift Manila local-midnight dates back a day", () => {
    // Dec 20 00:00 Asia/Manila === Dec 19 16:00 UTC — toISOString would yield 19.
    const localMidnight = new Date(2026, 11, 20);
    expect(localMidnight.toISOString().slice(0, 10)).toBe("2026-12-19");
    expect(asCalendarDateIso(localMidnight)).toBe("2026-12-20");
  });
});
