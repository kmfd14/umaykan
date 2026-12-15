import { nanoid } from "nanoid";
import { createUser } from "@/lib/auth";
import { isRemotePostgres, sql } from "@/lib/db";
import {
  DEFAULT_BOT_FAQ,
  DEFAULT_BOT_SCOPE_NOTES,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_RESORT_TERMS,
} from "@/lib/default-terms";
import { ensureSchema } from "@/lib/schema";
import { generateToken, hashToken } from "@/lib/secrets";
import {
  DEFAULT_ABOUT_EXTRA,
  DEFAULT_HERO_SUPPORT,
  DEFAULT_SITE_AMENITIES,
  DEFAULT_SITE_FACTS,
  siteAmenitiesToJson,
  siteFactsToJson,
} from "@/lib/site-content";

export const DEMO_RESORT_ID = "resort_silong";
export const DEMO_CONFIRMATION_TOKEN = "demo-silong-reyes";
export const DEMO_REVIEW_TOKEN = "demo-silong-santos";
export const DEMO_SLUG = "silong-private-pool";
/** Stable 8-char demo booking refs for local Guest Booking lookup. */
export const DEMO_BOOKING_NUMBERS: Record<string, string> = {
  bk_reyes: "REYES7K2",
  bk_santos: "SANTOS9M",
  bk_cruz: "CRUZ4N8P",
  bk_dy: "DYHOLD3Q",
  bk_lim: "LIM8W2R5",
  bk_ong: "ONG6T9V4",
  bk_tan: "TAN2H5J8",
};

const isPublishedHost = Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);
/**
 * Demo owner + Silong + sample bookings.
 * - PGlite: always on (local).
 * - Supabase/Postgres: only when UMAYKAN_SEED_DEMO=1 and not a published host.
 * Published (CURSOR_APP_ID / VERCEL) never seeds guessable demo accounts.
 */
const useDemoSeed =
  !isPublishedHost &&
  (!isRemotePostgres() || process.env.UMAYKAN_SEED_DEMO?.trim() === "1");
/** Published hosts and any Supabase/Postgres URL need an explicit admin. */
const requireBootstrapAdmin = isRemotePostgres() || isPublishedHost;

export const DEMO_OWNER_EMAIL = "owner@silong.local";
export const DEMO_OWNER_PASSWORD = "Owner123!local";

export async function ensureSeeded(): Promise<void> {
  await ensureSchema();
  await ensureUsersAndSilong();
  await scrubPublishedDemoBookings();
}

async function ensureUsersAndSilong(): Promise<void> {
  const existing = await sql<{ id: string; slug: string | null; owner_user_id: string }>(
    "select id, slug, owner_user_id from resort where id = $1 limit 1",
    [DEMO_RESORT_ID],
  );

  let adminId: string;
  let ownerId: string;

  const adminRows = await sql<{ id: string }>(
    `select id from users where role = 'platform_admin' order by created_at asc limit 1`,
  );
  if (adminRows[0]) {
    adminId = adminRows[0].id;
  } else {
    const email =
      process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() ||
      (requireBootstrapAdmin ? null : "admin@umaykan.local");
    const password =
      process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim() ||
      (requireBootstrapAdmin ? null : "Admin123!local");
    if (!email || !password) {
      throw new Error(
        "BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD are required",
      );
    }
    const admin = await createUser({
      email,
      name: "Platform Admin",
      password,
      role: "platform_admin",
    });
    adminId = admin.id;
  }

  const ownerRows = await sql<{ id: string }>(
    `select id from users where email = $1 limit 1`,
    [DEMO_OWNER_EMAIL],
  );
  if (ownerRows[0]) {
    ownerId = ownerRows[0].id;
  } else if (useDemoSeed) {
    const owner = await createUser({
      email: DEMO_OWNER_EMAIL,
      name: "Silong Owner",
      password: DEMO_OWNER_PASSWORD,
      role: "owner",
    });
    ownerId = owner.id;
  } else {
    ownerId = adminId;
  }

  void adminId;

  if (existing[0]) {
    const needsOwnerLink =
      useDemoSeed && existing[0].owner_user_id !== ownerId;
    if (!existing[0].slug || needsOwnerLink) {
      await sql(
        `update resort set
          slug = coalesce(nullif(slug, ''), $2),
          owner_user_id = $3,
          bot_personality = coalesce(nullif(bot_personality, ''), $4),
          bot_presentation_notes = coalesce(nullif(bot_presentation_notes, ''), $5),
          bot_name = coalesce(nullif(bot_name, ''), $6),
          active = true
         where id = $1`,
        [
          DEMO_RESORT_ID,
          DEMO_SLUG,
          ownerId,
          "Warm, clear Filipino-English. Short answers. Confirm dates and pax before quoting.",
          "Present as a private-pool whole-house staycation in Sta. Rosa, tropa-friendly, not hotel.",
          "Ana",
        ],
      );
    }
    await ensureRates(DEMO_RESORT_ID);
    await ensureDemoBotHashes(DEMO_RESORT_ID);
    await ensurePaymentCopy(DEMO_RESORT_ID);
    await ensureBotKnowledge(DEMO_RESORT_ID);
    await ensureSilongPsgc(DEMO_RESORT_ID);
    await ensureSiteContent(DEMO_RESORT_ID);
    if (useDemoSeed) {
      await seedBookings();
    }
    return;
  }

  const webhookHash = useDemoSeed ? hashToken(generateToken()) : "";
  const botHash = useDemoSeed ? hashToken(generateToken()) : "";

  await sql(
    `insert into resort (
      id, name, tagline, description, location_label, facebook_url,
      contact_phone, hero_image_url, currency, timezone,
      owner_user_id, slug, bot_name, bot_personality, bot_presentation_notes,
      webhook_secret_hash, bot_api_key_hash, active,
      terms_and_conditions, payment_instructions
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,'PHP','Asia/Manila',$9,$10,$11,$12,$13,$14,$15,true,$16,$17)
    on conflict (id) do nothing`,
    [
      DEMO_RESORT_ID,
      "Silong Private Pool",
      "Your tropa’s private staycation",
      "Buong bahay for your tropa: private pool, grill-ready yard, quiet cul-de-sac. Book the dates, send the deposit, we’re good.",
      "Sta. Rosa, Laguna",
      "https://facebook.com",
      "+639171112233",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2400&q=80",
      ownerId,
      DEMO_SLUG,
      "Ana",
      "Warm, clear Filipino-English. Short answers. Confirm dates and pax before quoting.",
      "Present as a private-pool whole-house staycation in Sta. Rosa, tropa-friendly, not hotel.",
      webhookHash,
      botHash,
      DEFAULT_RESORT_TERMS,
      DEFAULT_PAYMENT_INSTRUCTIONS,
    ],
  );

  await ensureRates(DEMO_RESORT_ID);
  await ensurePaymentCopy(DEMO_RESORT_ID);
  await ensureBotKnowledge(DEMO_RESORT_ID);
  await ensureSilongPsgc(DEMO_RESORT_ID);
  await ensureSiteContent(DEMO_RESORT_ID);
  if (useDemoSeed) {
    await seedBookings();
  }
}

async function ensureSiteContent(resortId: string): Promise<void> {
  await sql(
    `update resort set
      hero_support = case
        when coalesce(hero_support, '') = '' then $2 else hero_support
      end,
      about_extra = case
        when coalesce(about_extra, '') = '' then $3 else about_extra
      end,
      site_facts = case
        when site_facts is null
          or site_facts = '[]'::jsonb
          or site_facts::text = '[]'
        then $4::jsonb
        else site_facts
      end,
      site_amenities = case
        when site_amenities is null
          or site_amenities = '[]'::jsonb
          or site_amenities::text = '[]'
        then $5::jsonb
        else site_amenities
      end
     where id = $1`,
    [
      resortId,
      DEFAULT_HERO_SUPPORT,
      DEFAULT_ABOUT_EXTRA,
      siteFactsToJson(DEFAULT_SITE_FACTS),
      siteAmenitiesToJson(DEFAULT_SITE_AMENITIES),
    ],
  );
}

async function ensureSilongPsgc(resortId: string): Promise<void> {
  await sql(
    `update resort set
      region_code = case when coalesce(region_code,'') = '' then $2 else region_code end,
      region_name = case when coalesce(region_name,'') = '' then $3 else region_name end,
      province_code = case when coalesce(province_code,'') = '' then $4 else province_code end,
      province_name = case when coalesce(province_name,'') = '' then $5 else province_name end,
      city_code = case when coalesce(city_code,'') = '' then $6 else city_code end,
      city_name = case when coalesce(city_name,'') = '' then $7 else city_name end,
      location_label = case
        when location_label = '' or location_label = 'Sta. Rosa, Laguna' then $8
        else location_label
      end
     where id = $1`,
    [
      resortId,
      "040000000",
      "CALABARZON",
      "043400000",
      "Laguna",
      "043428000",
      "City of Santa Rosa",
      "City of Santa Rosa, Laguna, CALABARZON",
    ],
  );
}

async function scrubPublishedDemoBookings(): Promise<void> {
  // Keep seeded demo rows whenever demo seed is on (incl. Supabase testing).
  if (useDemoSeed) return;
  const demoTokens = [DEMO_CONFIRMATION_TOKEN, DEMO_REVIEW_TOKEN];
  await sql(
    `delete from reviews
     where booking_id in (
       select id from bookings
       where source = 'seed' or public_token = any($1::text[])
     )`,
    [demoTokens],
  );
  await sql(
    `delete from ledger_entries
     where booking_id in (
       select id from bookings
       where source = 'seed' or public_token = any($1::text[])
     )`,
    [demoTokens],
  );
  await sql(
    `delete from bookings
     where source = 'seed' or public_token = any($1::text[])`,
    [demoTokens],
  );
}

async function ensurePaymentCopy(resortId: string): Promise<void> {
  const rows = await sql<{ terms_and_conditions: string; payment_instructions: string }>(
    `select terms_and_conditions, payment_instructions from resort where id = $1`,
    [resortId],
  );
  const current = rows[0];
  if (!current) return;
  const terms = current.terms_and_conditions?.trim() ?? "";
  const looksLegacyShort =
    terms === "" ||
    (terms.startsWith("1. A deposit is required") && terms.length < 600);
  if (looksLegacyShort) {
    await sql(`update resort set terms_and_conditions = $2 where id = $1`, [
      resortId,
      DEFAULT_RESORT_TERMS,
    ]);
  }
  if (!current.payment_instructions?.trim()) {
    await sql(`update resort set payment_instructions = $2 where id = $1`, [
      resortId,
      DEFAULT_PAYMENT_INSTRUCTIONS,
    ]);
  }
}

/** Fill empty bot FAQ / scope with Silong seed copy for sandbox accuracy tests. */
async function ensureBotKnowledge(resortId: string): Promise<void> {
  const rows = await sql<{ bot_faq: string; bot_scope_notes: string }>(
    `select bot_faq, bot_scope_notes from resort where id = $1`,
    [resortId],
  );
  const current = rows[0];
  if (!current) return;
  if (!current.bot_faq?.trim()) {
    await sql(`update resort set bot_faq = $2 where id = $1`, [
      resortId,
      DEFAULT_BOT_FAQ,
    ]);
  }
  if (!current.bot_scope_notes?.trim()) {
    await sql(`update resort set bot_scope_notes = $2 where id = $1`, [
      resortId,
      DEFAULT_BOT_SCOPE_NOTES,
    ]);
  }
}

async function ensureDemoBotHashes(resortId: string): Promise<void> {
  if (!useDemoSeed) return;
  const rows = await sql<{ webhook_secret_hash: string; bot_api_key_hash: string }>(
    `select webhook_secret_hash, bot_api_key_hash from resort where id = $1`,
    [resortId],
  );
  const row = rows[0];
  if (!row) return;
  if (!row.webhook_secret_hash || !row.bot_api_key_hash) {
    await sql(
      `update resort set
        webhook_secret_hash = case when webhook_secret_hash = '' then $2 else webhook_secret_hash end,
        bot_api_key_hash = case when bot_api_key_hash = '' then $3 else bot_api_key_hash end
       where id = $1`,
      [resortId, hashToken(generateToken()), hashToken(generateToken())],
    );
  }
}

async function ensureRates(resortId: string): Promise<void> {
  const existing = await sql<{ id: string }>(
    `select id from rate_items where resort_id = $1 limit 1`,
    [resortId],
  );
  if (!existing[0]) {
    await sql(
      `insert into rate_items (
        id, resort_id, name, description, capacity, area_sqm, units_count,
        weekday_rate_centavos, weekend_rate_centavos, active, sort_order,
        kind, unit_type
      ) values ($1,$2,$3,$4,$5,$6,1,$7,$8,true,1,'stay','villa')`,
      [
        `rate_${nanoid(8)}`,
        resortId,
        "Whole villa",
        "Private pool\nGrill-ready yard\nWhole-house kitchen",
        12,
        180,
        900_000,
        1_200_000,
      ],
    );
  } else {
    await sql(
      `update rate_items
       set area_sqm = case when coalesce(area_sqm, 0) = 0 then 180 else area_sqm end,
           description = case
             when description like '%sleeps%'
               then E'Private pool\nGrill-ready yard\nWhole-house kitchen'
             else description
           end
       where resort_id = $1 and kind = 'stay' and name = 'Whole villa'`,
      [resortId],
    );
  }
  if (!useDemoSeed) return;
  const addon = await sql<{ id: string }>(
    `select id from rate_items where resort_id = $1 and kind = 'addon' limit 1`,
    [resortId],
  );
  if (addon[0]) return;
  await sql(
    `insert into rate_items (
      id, resort_id, name, description, capacity,
      weekday_rate_centavos, weekend_rate_centavos, active, sort_order,
      kind, unit_type
    ) values ($1,$2,$3,$4,$5,$6,$7,true,2,'addon','')`,
    [
      `rate_${nanoid(8)}`,
      resortId,
      "Extra mattress",
      "Per mattress for the whole stay",
      4,
      50_000,
      50_000,
    ],
  );
}

async function seedBookings(): Promise<void> {
  const already = await sql<{ id: string }>(
    `select id from bookings where resort_id = $1 limit 1`,
    [DEMO_RESORT_ID],
  );
  if (already[0]) {
    await sql(
      `update bookings set deposit_amount_centavos = 1000000,
        notes = case
          when notes like 'Waiting for deposit%' then 'Awaiting owner deposit confirmation'
          else notes
        end
       where id = 'bk_dy' and status = 'inquiry'`,
    );
    await ensureDemoBookingNumbers();
    return;
  }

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
      token: DEMO_REVIEW_TOKEN,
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
      deposit: 1_000_000,
      notes: "Awaiting owner deposit confirmation",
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
      notes: "Cancelled: found another villa.",
      source: "seed",
      order: 1,
      paid: 0,
      method: "other",
    },
  ];

  for (const b of seeds) {
    const bookingNumber =
      DEMO_BOOKING_NUMBERS[b.id] ??
      b.id.replace(/^bk_/i, "").toUpperCase().padEnd(8, "X").slice(0, 8);
    await sql(
      `insert into bookings (
        id, resort_id, public_token, booking_number, status, guest_name, guest_phone,
        guest_facebook_name, check_in, check_out, guests_count, unit_label,
        total_amount_centavos, deposit_amount_centavos, notes, source,
        external_ref, board_order
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Whole villa',$12,$13,$14,$15,$16,$17)
      on conflict (id) do nothing`,
      [
        b.id,
        DEMO_RESORT_ID,
        b.token,
        bookingNumber,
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

async function ensureDemoBookingNumbers(): Promise<void> {
  for (const [id, number] of Object.entries(DEMO_BOOKING_NUMBERS)) {
    await sql(`update bookings set booking_number = $2 where id = $1`, [
      id,
      number,
    ]);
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
