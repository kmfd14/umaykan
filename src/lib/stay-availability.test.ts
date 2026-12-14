import { describe, expect, it } from "vitest";
import {
  assertStayInventory,
  listAvailableStays,
  planExtraPax,
  remainingUnits,
  unitsConsumedForRate,
  type AvailabilityBooking,
} from "./stay-availability";
import type { RateItem } from "./types";

const stay = (overrides: Partial<RateItem> = {}): RateItem => ({
  id: "rate_room",
  resort_id: "resort_1",
  name: "Garden room",
  description: "",
  capacity: 2,
  area_sqm: 20,
  units_count: 2,
  extra_pax_max: 0,
  extra_pax_fee_centavos: 0,
  extra_bed_addon_id: null,
  weekday_rate_centavos: 100_000,
  weekend_rate_centavos: 120_000,
  active: true,
  sort_order: 1,
  kind: "stay",
  unit_type: "room",
  deleted_at: null,
  ...overrides,
});

function booking(
  partial: Partial<AvailabilityBooking> &
    Pick<AvailabilityBooking, "id" | "check_in" | "check_out">,
): AvailabilityBooking {
  return {
    status: "reserved",
    rate_item_id: "rate_room",
    addon_snapshot: "[]",
    ...partial,
  };
}

describe("unitsConsumedForRate", () => {
  it("uses stay lines from snapshot when present", () => {
    const b = booking({
      id: "bk1",
      check_in: "2026-06-01",
      check_out: "2026-06-03",
      addon_snapshot: JSON.stringify([
        {
          kind: "stay",
          id: "rate_room",
          name: "Garden room",
          quantity: 2,
          amount_centavos: 200_000,
        },
      ]),
    });
    expect(unitsConsumedForRate(b, "rate_room")).toBe(2);
  });

  it("falls back to rate_item_id as qty 1", () => {
    const b = booking({
      id: "bk1",
      check_in: "2026-06-01",
      check_out: "2026-06-03",
    });
    expect(unitsConsumedForRate(b, "rate_room")).toBe(1);
    expect(unitsConsumedForRate(b, "other")).toBe(0);
  });
});

describe("remainingUnits", () => {
  it("returns full inventory when no bookings", () => {
    expect(
      remainingUnits("rate_room", 2, "2026-06-01", "2026-06-03", []),
    ).toBe(2);
  });

  it("reduces by overlapping reserved bookings", () => {
    const bookings = [
      booking({
        id: "bk1",
        check_in: "2026-06-01",
        check_out: "2026-06-03",
      }),
    ];
    expect(
      remainingUnits("rate_room", 2, "2026-06-01", "2026-06-03", bookings),
    ).toBe(1);
  });
});

describe("listAvailableStays", () => {
  it("hides the pool when remaining cannot cover guests together", () => {
    const bookings = [
      booking({
        id: "bk1",
        check_in: "2026-06-01",
        check_out: "2026-06-03",
        addon_snapshot: JSON.stringify([
          {
            kind: "stay",
            id: "rate_room",
            name: "Garden room",
            quantity: 2,
            amount_centavos: 1,
          },
        ]),
      }),
    ];
    const offers = listAvailableStays(
      [stay()],
      2,
      "2026-06-01",
      "2026-06-03",
      bookings,
    );
    expect(offers).toHaveLength(0);
  });

  it("lists 12-pax and 4-pax villas together for 16 guests", () => {
    const offers = listAvailableStays(
      [
        stay({
          id: "villa_12",
          name: "Main villa",
          capacity: 12,
          units_count: 1,
          unit_type: "villa",
        }),
        stay({
          id: "villa_4",
          name: "Garden villa",
          capacity: 4,
          units_count: 1,
          unit_type: "villa",
        }),
      ],
      16,
      "2026-06-01",
      "2026-06-03",
      [],
    );
    expect(offers.map((o) => o.id).sort()).toEqual(["villa_12", "villa_4"]);
  });

  it("returns empty when only a 4-pax villa remains for 16 guests", () => {
    const offers = listAvailableStays(
      [
        stay({
          id: "villa_4",
          capacity: 4,
          units_count: 1,
        }),
      ],
      16,
      "2026-06-01",
      "2026-06-03",
      [],
    );
    expect(offers).toHaveLength(0);
  });

  it("offers a stay alone when extra pax headroom covers guests", () => {
    const offers = listAvailableStays(
      [
        stay({
          id: "villa_12",
          capacity: 12,
          units_count: 1,
          extra_pax_max: 4,
          extra_bed_addon_id: "rate_bed",
        }),
      ],
      16,
      "2026-06-01",
      "2026-06-03",
      [],
    );
    expect(offers).toHaveLength(1);
    expect(offers[0]?.id).toBe("villa_12");
  });
});

describe("planExtraPax", () => {
  it("requires combined base capacity for 12+4 covering 16", () => {
    const plan = planExtraPax(
      [
        {
          stay: stay({ id: "a", capacity: 12, extra_pax_max: 0 }),
          quantity: 1,
        },
        {
          stay: stay({ id: "b", capacity: 4, extra_pax_max: 0 }),
          quantity: 1,
        },
      ],
      16,
    );
    expect(plan.baseBeds).toBe(16);
    expect(plan.extraGuests).toBe(0);
    expect(plan.maxBeds).toBe(16);
  });

  it("allocates extra guests to extra-bed headroom and required add-on", () => {
    const plan = planExtraPax(
      [
        {
          stay: stay({
            id: "villa_12",
            capacity: 12,
            extra_pax_max: 4,
            extra_pax_fee_centavos: 50_000,
            extra_bed_addon_id: "rate_bed",
          }),
          quantity: 1,
        },
      ],
      14,
    );
    expect(plan.extraGuests).toBe(2);
    expect(plan.extraByStayId.villa_12).toBe(2);
    expect(plan.extraBedQtyByAddonId.rate_bed).toBe(2);
  });
});

describe("assertStayInventory", () => {
  it("allows qty 2 when 2 units free", () => {
    expect(() =>
      assertStayInventory({
        stays: [stay()],
        stayLines: [{ id: "rate_room", quantity: 2 }],
        checkIn: "2026-06-01",
        checkOut: "2026-06-03",
        bookings: [],
      }),
    ).not.toThrow();
  });

  it("rejects qty 2 when only 1 unit free", () => {
    expect(() =>
      assertStayInventory({
        stays: [stay()],
        stayLines: [{ id: "rate_room", quantity: 2 }],
        checkIn: "2026-06-01",
        checkOut: "2026-06-03",
        bookings: [
          booking({
            id: "bk1",
            check_in: "2026-06-01",
            check_out: "2026-06-03",
          }),
        ],
      }),
    ).toThrow(/dates_overlap_existing_booking/);
  });
});
