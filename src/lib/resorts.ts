import { sql } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import type { Resort } from "@/lib/types";

function normalizeResort(row: Resort): Resort {
  return {
    ...row,
    owner_user_id: row.owner_user_id ?? null,
    slug: row.slug ?? null,
    bot_personality: row.bot_personality ?? "",
    bot_presentation_notes: row.bot_presentation_notes ?? "",
    webhook_secret_hash: row.webhook_secret_hash ?? "",
    bot_api_key_hash: row.bot_api_key_hash ?? "",
    active: Boolean(row.active ?? true),
    terms_and_conditions: row.terms_and_conditions ?? "",
    payment_instructions: row.payment_instructions ?? "",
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

export async function getResortForOwner(
  userId: string,
): Promise<Resort | null> {
  await ensureSeeded();
  const rows = await sql<Resort>(
    `select * from resort where owner_user_id = $1 order by created_at asc limit 1`,
    [userId],
  );
  return rows[0] ? normalizeResort(rows[0]) : null;
}

export async function listResorts(): Promise<Resort[]> {
  await ensureSeeded();
  const rows = await sql<Resort>(
    `select * from resort order by name asc`,
  );
  return rows.map(normalizeResort);
}
