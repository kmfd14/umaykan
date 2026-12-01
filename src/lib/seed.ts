import { nanoid } from "nanoid";
import { sql } from "@/lib/db";

export const DEMO_RESORT_ID = "resort_silong";
export const DEMO_CONFIRMATION_TOKEN = "demo-silong-reyes";

export async function ensureSeeded(): Promise<void> {
  const existing = await sql<{ id: string }>(
    "select id from resort where id = $1 limit 1",
    [DEMO_RESORT_ID],
  );
  if (existing.length > 0) return;

  await sql(
    `insert into resort (
      id, name, tagline, description, location_label, facebook_url,
      contact_phone, hero_image_url, currency, timezone
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,'PHP','Asia/Manila')`,
    [
      DEMO_RESORT_ID,
      "Silong Private Pool",
      "Your tropa’s private staycation",
      "Buong bahay for your tropa—private pool, grill-ready yard, quiet cul-de-sac. Book the dates, send the deposit, we’re good.",
      "Sta. Rosa, Laguna",
      "https://facebook.com",
      "+639171112233",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2400&q=80",
    ],
  );

  type SeedBooking = {
    id: string;
    token: string;
    status: string;
    guest: string;
    phone: string;
    fb: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    total: number;
    deposit: number;
    notes: string;
    source: string;
    order: number;
    paid: number;
    method: string;
  };

  const seeds: SeedBooking[] = [
    {
      id: "bk_reyes",
      token: DEMO_CONFIRMATION_TOKEN,
      status: "confirmed",
      guest: "Mara Reyes",
      phone: "+639171234567",
      fb: "Ate Mara",
      checkIn: manilaOffsetDays(0),
      checkOut: manilaOffsetDays(2),
      guests: 10,
      total: 1_800_000,
      deposit: 1_500_000,
      notes: "Balance due on check-in. Late arrival ok.",
      source: "seed",
      order: 1,
      paid: 1_500_000,
      method: "gcash",
    },
    {
      id: "bk_santos",
      token: nanoid(12),
      status: "checked_out",
      guest: "Jon Santos",
      phone: "+639189998877",
      fb: "Jon S.",
      checkIn: manilaOffsetDays(-2),
      checkOut: manilaOffsetDays(0),
      guests: 8,
      total: 1_400_000,
      deposit: 700_000,
      notes: "Settled in full.",
      source: "seed",
      order: 1,
      paid: 1_400_000,
      method: "bank",
    },
    {
      id: "bk_cruz",
      token: nanoid(12),
      status: "reserved",
      guest: "Liza Cruz",
      phone: "+639165554433",
      fb: "Liza C.",
      checkIn: manilaOffsetDays(5),
      checkOut: manilaOffsetDays(7),
      guests: 6,
      total: 1_200_000,
      deposit: 600_000,
      notes: "Deposit via GCash yesterday.",
      source: "make",
      order: 1,
      paid: 600_000,
      method: "gcash",
    },
    {
      id: "bk_dy",
      token: nanoid(12),
      status: "inquiry",
      guest: "Paolo Dy",
      phone: "+639227771122",
      fb: "Paolo",
      checkIn: manilaOffsetDays(12),
      checkOut: manilaOffsetDays(14),
      guests: 12,
      total: 2_000_000,
      deposit: 0,
      notes: "Waiting for deposit proof on FB.",
      source: "seed",
      order: 1,
      paid: 0,
      method: "other",
    },
    {
      id: "bk_lim",
      token: nanoid(12),
      status: "checked_in",
      guest: "Kara Lim",
      phone: "+639338881199",
      fb: "Kara Lim",
      checkIn: manilaOffsetDays(-1),
      checkOut: manilaOffsetDays(1),
      guests: 9,
      total: 1_600_000,
      deposit: 800_000,
      notes: "On property. Balance still open.",
      source: "seed",
      order: 1,
      paid: 800_000,
      method: "gcash",
    },
    {
      id: "bk_ong",
      token: nanoid(12),
      status: "reserved",
      guest: "Ben Ong",
      phone: "+639451112244",
      fb: "Ben O.",
      checkIn: manilaOffsetDays(9),
      checkOut: manilaOffsetDays(11),
      guests: 7,
      total: 1_300_000,
      deposit: 650_000,
      notes: "",
      source: "seed",
      order: 2,
      paid: 650_000,
      method: "cash",
    },
    {
      id: "bk_tan",
      token: nanoid(12),
      status: "cancelled",
      guest: "Nina Tan",
      phone: "+639209990011",
      fb: "Nina",
      checkIn: manilaOffsetDays(3),
      checkOut: manilaOffsetDays(4),
      guests: 4,
      total: 800_000,
      deposit: 0,
      notes: "Cancelled — found another villa.",
      source: "seed",
      order: 1,
      paid: 0,
      method: "other",
    },
  ];

  for (const b of seeds) {
    await sql(
      `insert into bookings (
        id, resort_id, public_token, status, guest_name, guest_phone,
        guest_facebook_name, check_in, check_out, guests_count, unit_label,
        total_amount_centavos, deposit_amount_centavos, notes, source,
        external_ref, board_order
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Whole villa',$11,$12,$13,$14,$15,$16)`,
      [
        b.id,
        DEMO_RESORT_ID,
        b.token,
        b.status,
        b.guest,
        b.phone,
        b.fb,
        b.checkIn,
        b.checkOut,
        b.guests,
        b.total,
        b.deposit,
        b.notes,
        b.source,
        b.source === "make" ? `seed-${b.id}` : null,
        b.order,
      ],
    );

    if (b.paid > 0) {
      const depositPart = Math.min(b.paid, b.deposit || b.paid);
      await sql(
        `insert into ledger_entries (
          id, booking_id, kind, label, amount_centavos, status, paid_at, method
        ) values ($1,$2,'deposit',$3,$4,'cleared', now(), $5)`,
        [nanoid(12), b.id, "Initial deposit", depositPart, b.method],
      );
      const rest = b.paid - depositPart;
      if (rest > 0) {
        await sql(
          `insert into ledger_entries (
            id, booking_id, kind, label, amount_centavos, status, paid_at, method
          ) values ($1,$2,'balance',$3,$4,'cleared', now(), $5)`,
          [nanoid(12), b.id, "Balance settlement", rest, b.method],
        );
      }
    }
  }
}

function manilaOffsetDays(offset: number): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const now = new Date();
  const parts = formatter.formatToParts(now);
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);
  const utc = Date.UTC(y, m - 1, d + offset);
  return new Date(utc).toISOString().slice(0, 10);
}
