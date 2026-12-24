import { describe, expect, it } from "vitest";
import {
  isWeekendNight,
  quoteStay,
  weekdayOfYmd,
} from "./stay-quote";

describe("stay quote", () => {
  it("treats Manila Friday as Friday, not the UTC previous day", () => {
    expect(weekdayOfYmd("2026-12-25")).toBe(5);
    expect(isWeekendNight("2026-12-25")).toBe(true);
    expect(isWeekendNight("2026-12-24")).toBe(false);
  });

  it("prices each night instead of the whole stay", () => {
    const quote = quoteStay({
      checkIn: "2026-12-24",
      checkOut: "2026-12-27",
      weekdayCentavos: 100_000,
      weekendCentavos: 150_000,
    });
    expect(quote).toEqual({
      nights: 3,
      weekdayNights: 1,
      weekendNights: 2,
      total: 400_000,
      deposit: 200_000,
    });
  });

  it("rejects inverted or invalid dates", () => {
    expect(
      quoteStay({
        checkIn: "2026-12-27",
        checkOut: "2026-12-24",
        weekdayCentavos: 1,
        weekendCentavos: 1,
      }),
    ).toBeNull();
    expect(
      quoteStay({
        checkIn: "not-a-date",
        checkOut: "2026-12-24",
        weekdayCentavos: 1,
        weekendCentavos: 1,
      }),
    ).toBeNull();
  });
});
