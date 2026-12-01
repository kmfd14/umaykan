import { describe, expect, it } from "vitest";
import { getReviewEligibility } from "./reviews";

describe("getReviewEligibility", () => {
  it("hides before checkout", () => {
    expect(
      getReviewEligibility({ status: "confirmed", review: null }),
    ).toBe("hidden");
  });

  it("opens after checkout", () => {
    expect(
      getReviewEligibility({ status: "checked_out", review: null }),
    ).toBe("open");
  });

  it("marks submitted", () => {
    expect(
      getReviewEligibility({
        status: "checked_out",
        review: { id: "x" },
      }),
    ).toBe("submitted");
  });
});
