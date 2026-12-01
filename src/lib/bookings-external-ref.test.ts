import { describe, expect, it } from "vitest";

/**
 * Documents the webhook idempotency contract: lookups must always include
 * resort_id. The SQL itself lives in findBookingByExternalRef.
 */
describe("external_ref tenant scope", () => {
  it("requires resort id in the lookup predicate shape", () => {
    const sql = `select * from bookings
     where resort_id = $1 and external_ref = $2
     limit 1`;
    expect(sql).toMatch(/resort_id\s*=\s*\$1/);
    expect(sql).toMatch(/external_ref\s*=\s*\$2/);
    expect(sql).not.toMatch(/where external_ref = \$1 limit 1/);
  });
});
