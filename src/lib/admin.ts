import { nanoid } from "nanoid";
import { createUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_RESORT_TERMS,
} from "@/lib/default-terms";
import { sendOwnerInviteEmail } from "@/lib/email";
import { formatLocationLabel } from "@/lib/psgc";
import { generateToken, hashToken } from "@/lib/secrets";
import { assertValidSlug } from "@/lib/slugs";
import type { Resort, User } from "@/lib/types";

export type AdminPlatformOverview = {
  ownersTotal: number;
  ownersActive: number;
  resortsTotal: number;
  resortsActive: number;
  recentOwners: Pick<User, "id" | "name" | "email" | "active" | "created_at">[];
  recentResorts: Pick<
    Resort,
    "id" | "name" | "slug" | "location_label" | "active" | "created_at"
  >[];
};

export async function listOwners(): Promise<User[]> {
  return sql<User>(
    `select id, email, name, role, active, created_at
     from users where role = 'owner' order by created_at desc`,
  );
}

export async function getAdminPlatformOverview(): Promise<AdminPlatformOverview> {
  const [ownerCounts, resortCounts, recentOwners, recentResorts] =
    await Promise.all([
      sql<{ total: string | number; active: string | number }>(
        `select count(*)::int as total,
                count(*) filter (where active)::int as active
         from users where role = 'owner'`,
      ),
      sql<{ total: string | number; active: string | number }>(
        `select count(*)::int as total,
                count(*) filter (where active)::int as active
         from resort`,
      ),
      sql<Pick<User, "id" | "name" | "email" | "active" | "created_at">>(
        `select id, name, email, active, created_at
         from users where role = 'owner'
         order by created_at desc
         limit 5`,
      ),
      sql<
        Pick<
          Resort,
          "id" | "name" | "slug" | "location_label" | "active" | "created_at"
        >
      >(
        `select id, name, slug, location_label, active, created_at
         from resort
         order by created_at desc
         limit 5`,
      ),
    ]);

  return {
    ownersTotal: Number(ownerCounts[0]?.total ?? 0),
    ownersActive: Number(ownerCounts[0]?.active ?? 0),
    resortsTotal: Number(resortCounts[0]?.total ?? 0),
    resortsActive: Number(resortCounts[0]?.active ?? 0),
    recentOwners,
    recentResorts,
  };
}

export async function adminCreateOwner(input: {
  email: string;
  name: string;
  loginUrl: string;
}): Promise<{
  user: User;
  tempPassword: string;
  email: Awaited<ReturnType<typeof sendOwnerInviteEmail>>;
}> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!email || !name) {
    throw new Error("Name and email are required");
  }
  const existing = await sql<{ id: string }>(
    `select id from users where email = $1 limit 1`,
    [email],
  );
  if (existing[0]) {
    throw new Error("That email is already in use");
  }
  const tempPassword = generateToken(12);
  const user = await createUser({
    email,
    name,
    password: tempPassword,
    role: "owner",
  });
  const invite = await sendOwnerInviteEmail({
    to: user.email,
    name: user.name,
    tempPassword,
    loginUrl: input.loginUrl,
  });
  return { user, tempPassword, email: invite };
}

export async function adminCreateResort(input: {
  ownerUserId: string;
  name: string;
  slug: string;
  tagline?: string;
  region_code?: string;
  region_name?: string;
  province_code?: string;
  province_name?: string;
  city_code?: string;
  city_name?: string;
  barangay_code?: string;
  barangay_name?: string;
  street_address?: string;
}): Promise<Resort> {
  const slug = assertValidSlug(input.slug);
  const id = `resort_${nanoid(8)}`;
  const location_label = formatLocationLabel({
    street_address: input.street_address,
    barangay_name: input.barangay_name,
    city_name: input.city_name,
    province_name: input.province_name,
    region_name: input.region_name,
  });
  await sql(
    `insert into resort (
      id, name, tagline, description, location_label, facebook_url,
      contact_phone, hero_image_url, currency, timezone,
      owner_user_id, slug, bot_personality, bot_presentation_notes,
      webhook_secret_hash, bot_api_key_hash, active,
      region_code, region_name, province_code, province_name,
      city_code, city_name, barangay_code, barangay_name, street_address
    ) values (
      $1,$2,$3,'',$4,'','','','PHP','Asia/Manila',$5,$6,'','','','',true,
      $7,$8,$9,$10,$11,$12,$13,$14,$15
    )`,
    [
      id,
      input.name.trim(),
      input.tagline?.trim() ?? "",
      location_label,
      input.ownerUserId,
      slug,
      input.region_code?.trim() ?? "",
      input.region_name?.trim() ?? "",
      input.province_code?.trim() ?? "",
      input.province_name?.trim() ?? "",
      input.city_code?.trim() ?? "",
      input.city_name?.trim() ?? "",
      input.barangay_code?.trim() ?? "",
      input.barangay_name?.trim() ?? "",
      input.street_address?.trim() ?? "",
    ],
  );
  await sql(
    `update resort set
      description = $2,
      terms_and_conditions = $3,
      payment_instructions = $4
     where id = $1`,
    [
      id,
      input.tagline?.trim() ?? "",
      DEFAULT_RESORT_TERMS,
      DEFAULT_PAYMENT_INSTRUCTIONS,
    ],
  );
  const rows = await sql<Resort>(`select * from resort where id = $1`, [id]);
  return rows[0]!;
}

export async function adminUpdateResort(
  resortId: string,
  input: {
    ownerUserId: string;
    name: string;
    slug: string;
    tagline: string;
    description: string;
    facebook_url: string;
    contact_phone: string;
    active: boolean;
    region_code?: string;
    region_name?: string;
    province_code?: string;
    province_name?: string;
    city_code?: string;
    city_name?: string;
    barangay_code?: string;
    barangay_name?: string;
    street_address?: string;
  },
): Promise<void> {
  const slug = assertValidSlug(input.slug);
  const location_label = formatLocationLabel({
    street_address: input.street_address,
    barangay_name: input.barangay_name,
    city_name: input.city_name,
    province_name: input.province_name,
    region_name: input.region_name,
  });
  await sql(
    `update resort set
      owner_user_id = $2,
      name = $3,
      slug = $4,
      tagline = $5,
      description = $6,
      facebook_url = $7,
      contact_phone = $8,
      active = $9,
      location_label = $10,
      region_code = $11,
      region_name = $12,
      province_code = $13,
      province_name = $14,
      city_code = $15,
      city_name = $16,
      barangay_code = $17,
      barangay_name = $18,
      street_address = $19
     where id = $1`,
    [
      resortId,
      input.ownerUserId,
      input.name.trim(),
      slug,
      input.tagline.trim(),
      input.description.trim(),
      input.facebook_url.trim(),
      input.contact_phone.trim(),
      input.active,
      location_label,
      input.region_code?.trim() ?? "",
      input.region_name?.trim() ?? "",
      input.province_code?.trim() ?? "",
      input.province_name?.trim() ?? "",
      input.city_code?.trim() ?? "",
      input.city_name?.trim() ?? "",
      input.barangay_code?.trim() ?? "",
      input.barangay_name?.trim() ?? "",
      input.street_address?.trim() ?? "",
    ],
  );
}

export async function adminUpdateBotProfile(
  resortId: string,
  input: {
    bot_name: string;
    bot_personality: string;
    bot_presentation_notes: string;
    bot_faq: string;
    bot_scope_notes: string;
    bot_markup_bps: number;
    terms_and_conditions: string;
  },
): Promise<void> {
  const markup = Number.isFinite(input.bot_markup_bps)
    ? Math.max(0, Math.min(10000, Math.round(input.bot_markup_bps)))
    : 1000;
  await sql(
    `update resort set
      bot_name = $2,
      bot_personality = $3,
      bot_presentation_notes = $4,
      bot_faq = $5,
      bot_scope_notes = $6,
      bot_markup_bps = $7,
      terms_and_conditions = $8
     where id = $1`,
    [
      resortId,
      input.bot_name.trim().slice(0, 80),
      input.bot_personality,
      input.bot_presentation_notes,
      input.bot_faq,
      input.bot_scope_notes,
      markup,
      input.terms_and_conditions.trim(),
    ],
  );
}

export async function adminRotateBotApiKey(
  resortId: string,
): Promise<{ plaintext: string }> {
  const plaintext = generateToken(24);
  await sql(`update resort set bot_api_key_hash = $2 where id = $1`, [
    resortId,
    hashToken(plaintext),
  ]);
  return { plaintext };
}

export async function adminRotateWebhookSecret(
  resortId: string,
): Promise<{ plaintext: string }> {
  const plaintext = generateToken(24);
  await sql(`update resort set webhook_secret_hash = $2 where id = $1`, [
    resortId,
    hashToken(plaintext),
  ]);
  return { plaintext };
}

export async function adminSetResortActive(
  resortId: string,
  active: boolean,
): Promise<void> {
  await sql(`update resort set active = $2 where id = $1`, [resortId, active]);
}
