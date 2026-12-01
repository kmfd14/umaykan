import { afterAll, describe, expect, it } from "vitest";
import { createBookingFromWebhook } from "./bookings";
import { sql } from "./db";
import { ensureSeeded, DEMO_RESORT_ID } from "./seed";
import { hashToken } from "./secrets";

describe("createBookingFromWebhook external_ref tenancy", () => {
  afterAll(async () => {
    await sql(`delete from ledger_entries where booking_id like 'bk_test_%'`);
    await sql(`delete from bookings where id like 'bk_test_%' or external_ref like 'ext-test-%'`);
    await sql(`delete from resort where id = 'resort_other_test'`);
  });

  it("does not return another resort booking for the same external_ref", async () => {
    await ensureSeeded();
    await sql(
      `insert into resort (
        id, name, tagline, description, location_label, facebook_url,
        contact_phone, hero_image_url, currency, timezone, slug, active,
        webhook_secret_hash, bot_api_key_hash
      ) values (
        'resort_other_test', 'Other', '', '', '', '', '', '', 'PHP', 'Asia/Manila',
        'other-test-villa', true, $1, $2
      )
      on conflict (id) do nothing`,
      [hashToken("wh-other"), hashToken("bot-other")],
    );

    const sharedRef = `ext-test-${Date.now()}`;
    const first = await createBookingFromWebhook({
      resortId: DEMO_RESORT_ID,
      guest_name: "Tenant A Guest",
      guest_phone: "+639170000001",
      check_in: "2027-01-10",
      check_out: "2027-01-12",
      guests_count: 4,
      total_amount: 9000,
      deposit_amount: 4500,
      payment_confirmed: true,
      external_ref: sharedRef,
    });
    expect(first.created).toBe(true);

    const second = await createBookingFromWebhook({
      resortId: "resort_other_test",
      guest_name: "Tenant B Guest",
      guest_phone: "+639170000002",
      check_in: "2027-02-10",
      check_out: "2027-02-12",
      guests_count: 3,
      total_amount: 8000,
      deposit_amount: 4000,
      payment_confirmed: true,
      external_ref: sharedRef,
    });
    expect(second.created).toBe(true);
    expect(second.booking.resort_id).toBe("resort_other_test");
    expect(second.booking.guest_name).toBe("Tenant B Guest");
    expect(second.booking.id).not.toBe(first.booking.id);

    const replay = await createBookingFromWebhook({
      resortId: DEMO_RESORT_ID,
      guest_name: "Should Ignore",
      check_in: "2027-03-10",
      check_out: "2027-03-12",
      guests_count: 2,
      total_amount: 7000,
      deposit_amount: 3500,
      payment_confirmed: true,
      external_ref: sharedRef,
    });
    expect(replay.created).toBe(false);
    expect(replay.booking.id).toBe(first.booking.id);
    expect(replay.booking.guest_name).toBe("Tenant A Guest");
  });
});
