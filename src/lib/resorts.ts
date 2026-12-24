import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  parseSiteAmenities,
  parseSiteFacts,
  siteAmenitiesToJson,
  siteFactsToJson,
} from "@/lib/site-content";
import type { PublicResort, Resort, SiteAmenity, SiteFact } from "@/lib/types";

export const OWNER_RESORT_COOKIE = "umaykan_resort";

function normalizeResort(row: Resort): Resort {
  return {
    ...row,
    owner_user_id: row.owner_user_id ?? null,
    slug: row.slug ?? null,
    bot_name: row.bot_name ?? "",
    bot_personality: row.bot_personality ?? "",
    bot_presentation_notes: row.bot_presentation_notes ?? "",
    bot_faq: row.bot_faq ?? "",
    bot_scope_notes: row.bot_scope_notes ?? "",
    bot_markup_bps: Number(row.bot_markup_bps ?? 1000),
    webhook_secret_hash: row.webhook_secret_hash ?? "",
    bot_api_key_hash: row.bot_api_key_hash ?? "",
    active: Boolean(row.active ?? true),
    terms_and_conditions: row.terms_and_conditions ?? "",
    payment_instructions: row.payment_instructions ?? "",
    region_code: row.region_code ?? "",
    region_name: row.region_name ?? "",
    province_code: row.province_code ?? "",
    province_name: row.province_name ?? "",
    city_code: row.city_code ?? "",
    city_name: row.city_name ?? "",
    barangay_code: row.barangay_code ?? "",
    barangay_name: row.barangay_name ?? "",
    street_address: row.street_address ?? "",
    hero_support: row.hero_support ?? "",
    about_extra: row.about_extra ?? "",
    site_facts: parseSiteFacts(row.site_facts),
    site_amenities: parseSiteAmenities(row.site_amenities),
  };
}

export async function updateResortPaymentProfile(
  resortId: string,
  input: { terms_and_conditions: string; payment_instructions: string },
): Promise<void> {
  await sql(
    `update resort set
      terms_and_conditions = $2,
      payment_instructions = $3
     where id = $1`,
    [
      resortId,
      input.terms_and_conditions.trim(),
      input.payment_instructions.trim(),
    ],
  );
}

export async function updateResortSiteContent(
  resortId: string,
  input: {
    tagline: string;
    description: string;
    hero_support: string;
    about_extra: string;
    site_facts: SiteFact[];
    site_amenities: SiteAmenity[];
  },
): Promise<void> {
  await sql(
    `update resort set
      tagline = $2,
      description = $3,
      hero_support = $4,
      about_extra = $5,
      site_facts = $6::jsonb,
      site_amenities = $7::jsonb
     where id = $1`,
    [
      resortId,
      input.tagline.trim(),
      input.description.trim(),
      input.hero_support.trim(),
      input.about_extra.trim(),
      siteFactsToJson(input.site_facts),
      siteAmenitiesToJson(input.site_amenities),
    ],
  );
}

export async function getResortBySlug(slug: string): Promise<Resort | null> {
  await ensureSeeded();
  const rows = await sql<Resort>(
    `select * from resort where slug = $1 and active = true limit 1`,
    [slug],
  );
  return rows[0] ? normalizeResort(rows[0]) : null;
}

export async function getResortById(id: string): Promise<Resort | null> {
  await ensureSeeded();
  const rows = await sql<Resort>(`select * from resort where id = $1 limit 1`, [
    id,
  ]);
  return rows[0] ? normalizeResort(rows[0]) : null;
}

export async function listResortsForOwner(userId: string): Promise<Resort[]> {
  await ensureSeeded();
  const rows = await sql<Resort>(
    `select * from resort where owner_user_id = $1 order by name asc`,
    [userId],
  );
  return rows.map(normalizeResort);
}

export async function ownerOwnsResort(
  userId: string,
  resortId: string,
): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `select id from resort where id = $1 and owner_user_id = $2 limit 1`,
    [resortId, userId],
  );
  return Boolean(rows[0]);
}

async function selectedOwnerResortId(): Promise<string | null> {
  try {
    const jar = await cookies();
    return jar.get(OWNER_RESORT_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getResortForOwner(
  userId: string,
): Promise<Resort | null> {
  const resorts = await listResortsForOwner(userId);
  if (resorts.length === 0) return null;
  const selected = await selectedOwnerResortId();
  return resorts.find((resort) => resort.id === selected) ?? resorts[0] ?? null;
}

/** Keep hash values on the server. Presence stays visible as a non-secret marker. */
export function withoutClientSecrets(resort: Resort): Resort {
  return {
    ...resort,
    webhook_secret_hash: resort.webhook_secret_hash ? "configured" : "",
    bot_api_key_hash: resort.bot_api_key_hash ? "configured" : "",
  };
}

export function toPublicResort(resort: Resort): PublicResort {
  return {
    id: resort.id,
    name: resort.name,
    tagline: resort.tagline,
    description: resort.description,
    location_label: resort.location_label,
    facebook_url: resort.facebook_url,
    contact_phone: resort.contact_phone,
    hero_image_url: resort.hero_image_url,
    slug: resort.slug,
    terms_and_conditions: resort.terms_and_conditions,
    payment_instructions: resort.payment_instructions,
  };
}

export async function listResorts(): Promise<Resort[]> {
  await ensureSeeded();
  const rows = await sql<Resort>(
    `select * from resort order by name asc`,
  );
  return rows.map(normalizeResort);
}
