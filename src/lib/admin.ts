import { nanoid } from "nanoid";
import { createUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { generateToken, hashToken } from "@/lib/secrets";
import { assertValidSlug } from "@/lib/slugs";
import type { Resort, User } from "@/lib/types";

export async function listOwners(): Promise<User[]> {
  return sql<User>(
    `select id, email, name, role, active, created_at
     from users where role = 'owner' order by created_at desc`,
  );
}

export async function adminCreateOwner(input: {
  email: string;
  name: string;
  password: string;
}): Promise<User> {
  return createUser({
    email: input.email,
    name: input.name,
    password: input.password,
    role: "owner",
  });
}

export async function adminCreateResort(input: {
  ownerUserId: string;
  name: string;
  slug: string;
  tagline?: string;
  location_label?: string;
}): Promise<Resort> {
  const slug = assertValidSlug(input.slug);
  const id = `resort_${nanoid(8)}`;
  await sql(
    `insert into resort (
      id, name, tagline, description, location_label, facebook_url,
      contact_phone, hero_image_url, currency, timezone,
      owner_user_id, slug, bot_personality, bot_presentation_notes,
      webhook_secret_hash, bot_api_key_hash, active
    ) values ($1,$2,$3,'',$4,'','','','PHP','Asia/Manila',$5,$6,'','','','',true)`,
    [
      id,
      input.name.trim(),
      input.tagline?.trim() ?? "",
      input.location_label?.trim() ?? "",
      input.ownerUserId,
      slug,
    ],
  );
  const rows = await sql<Resort>(`select * from resort where id = $1`, [id]);
  return rows[0]!;
}

export async function adminUpdateBotProfile(
  resortId: string,
  input: { bot_personality: string; bot_presentation_notes: string },
): Promise<void> {
  await sql(
    `update resort set bot_personality = $2, bot_presentation_notes = $3 where id = $1`,
    [resortId, input.bot_personality, input.bot_presentation_notes],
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
