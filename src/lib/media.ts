import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import type { MediaAsset } from "@/lib/types";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 2_000_000;

export type MediaSection = MediaAsset["section"];

export async function listMediaAssets(resortId: string): Promise<MediaAsset[]> {
  return sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at
     from media_assets
     where resort_id = $1
     order by sort_order asc, created_at asc`,
    [resortId],
  );
}

export async function getMediaBytes(
  id: string,
): Promise<{ content_type: string; bytes: Uint8Array } | null> {
  const rows = await sql<{ content_type: string; bytes: Uint8Array }>(
    `select content_type, bytes from media_assets where id = $1 limit 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getBirSeal(
  resortId: string,
): Promise<MediaAsset | null> {
  return getMediaBySection(resortId, "bir_seal");
}

export async function getPaymentQr(
  resortId: string,
): Promise<MediaAsset | null> {
  return getMediaBySection(resortId, "payment_qr");
}

async function getMediaBySection(
  resortId: string,
  section: MediaSection,
): Promise<MediaAsset | null> {
  const rows = await sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at
     from media_assets
     where resort_id = $1 and section = $2
     order by created_at desc
     limit 1`,
    [resortId, section],
  );
  return rows[0] ?? null;
}

export async function createMediaAsset(input: {
  resortId: string;
  section: MediaSection;
  title: string;
  caption: string;
  contentType: string;
  bytes: Uint8Array;
}): Promise<MediaAsset> {
  if (!ALLOWED.has(input.contentType)) {
    throw Object.assign(new Error("unsupported_content_type"), { status: 400 });
  }
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > MAX_BYTES) {
    throw Object.assign(new Error("file_too_large"), { status: 400 });
  }
  if (input.section === "bir_seal" || input.section === "payment_qr") {
    await sql(
      `delete from media_assets where resort_id = $1 and section = $2`,
      [input.resortId, input.section],
    );
  }
  const id = `media_${nanoid(10)}`;
  const sortRows = await sql<{ n: number }>(
    `select coalesce(max(sort_order), 0) + 1 as n from media_assets where resort_id = $1`,
    [input.resortId],
  );
  await sql(
    `insert into media_assets (
      id, resort_id, section, title, caption, content_type, bytes, byte_size, sort_order
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      input.resortId,
      input.section,
      input.title.trim(),
      input.caption.trim(),
      input.contentType,
      input.bytes,
      input.bytes.byteLength,
      Number(sortRows[0]?.n ?? 1),
    ],
  );
  const rows = await sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at
     from media_assets where id = $1`,
    [id],
  );
  return rows[0]!;
}

export async function deleteMediaAsset(
  id: string,
  resortId: string,
): Promise<void> {
  await sql(`delete from media_assets where id = $1 and resort_id = $2`, [
    id,
    resortId,
  ]);
}
