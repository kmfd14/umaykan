import { describe, expect, it } from "vitest";
import { formatLocationLabel } from "@/lib/psgc";

describe("formatLocationLabel", () => {
  it("joins non-empty PSGC parts", () => {
    expect(
      formatLocationLabel({
        street_address: "Blk 1 Lot 2",
        barangay_name: "Don Jose",
        city_name: "City of Santa Rosa",
        province_name: "Laguna",
        region_name: "CALABARZON",
      }),
    ).toBe(
      "Blk 1 Lot 2, Don Jose, City of Santa Rosa, Laguna, CALABARZON",
    );
  });
});
