import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import type { MediaAsset } from "@/lib/types";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5_000_000;

export type MediaSection = MediaAsset["section"];

function mapMedia(row: MediaAsset): MediaAsset {
  return {
    ...row,
    rate_item_id: row.rate_item_id ?? null,
  };
}

export async function listMediaAssets(resortId: string): Promise<MediaAsset[]> {
  const rows = await sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at, rate_item_id
     from media_assets
     where resort_id = $1
     order by sort_order asc, created_at asc`,
    [resortId],
  );
  return rows.map(mapMedia);
}

export async function listMediaForRateItem(
  resortId: string,
  rateItemId: string,
): Promise<MediaAsset[]> {
  const rows = await sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at, rate_item_id
     from media_assets
     where resort_id = $1 and rate_item_id = $2
     order by sort_order asc, created_at asc`,
    [resortId, rateItemId],
  );
  return rows.map(mapMedia);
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
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at, rate_item_id
     from media_assets
     where resort_id = $1 and section = $2
     order by created_at desc
     limit 1`,
    [resortId, section],
  );
  return rows[0] ? mapMedia(rows[0]) : null;
}

export async function createMediaAsset(input: {
  resortId: string;
  section: MediaSection;
  title: string;
  caption: string;
  contentType: string;
  bytes: Uint8Array;
  rateItemId?: string | null;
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
  const rateItemId =
    input.section === "bir_seal" || input.section === "payment_qr"
      ? null
      : input.rateItemId?.trim() || null;
  if (rateItemId) {
    const owned = await sql<{ id: string }>(
      `select id from rate_items
       where id = $1 and resort_id = $2 and kind = 'stay' and deleted_at is null
       limit 1`,
      [rateItemId, input.resortId],
    );
    if (!owned[0]) {
      throw Object.assign(new Error("stay_not_found"), { status: 400 });
    }
  }
  const id = `media_${nanoid(10)}`;
  const sortRows = await sql<{ n: number }>(
    `select coalesce(max(sort_order), 0) + 1 as n from media_assets where resort_id = $1`,
    [input.resortId],
  );
  await sql(
    `insert into media_assets (
      id, resort_id, section, title, caption, content_type, bytes, byte_size, sort_order, rate_item_id
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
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
      rateItemId,
    ],
  );
  const rows = await sql<MediaAsset>(
    `select id, resort_id, section, title, caption, content_type, byte_size, sort_order, created_at, rate_item_id
     from media_assets where id = $1`,
    [id],
  );
  return mapMedia(rows[0]!);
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

/** Link or unlink an existing photo to a stay. Does not copy bytes. */
export async function setMediaRateItem(
  mediaId: string,
  resortId: string,
  rateItemId: string | null,
): Promise<void> {
  if (rateItemId) {
    const owned = await sql<{ id: string }>(
      `select id from rate_items
       where id = $1 and resort_id = $2 and kind = 'stay' and deleted_at is null
       limit 1`,
      [rateItemId, resortId],
    );
    if (!owned[0]) {
      throw Object.assign(new Error("stay_not_found"), { status: 400 });
    }
  }
  const rows = await sql<{ id: string; section: string }>(
    `select id, section from media_assets where id = $1 and resort_id = $2 limit 1`,
    [mediaId, resortId],
  );
  const row = rows[0];
  if (!row) {
    throw Object.assign(new Error("media_not_found"), { status: 404 });
  }
  if (row.section === "bir_seal" || row.section === "payment_qr") {
    throw Object.assign(new Error("section_not_linkable"), { status: 400 });
  }
  await sql(
    `update media_assets set rate_item_id = $3
     where id = $1 and resort_id = $2`,
    [mediaId, resortId, rateItemId],
  );
}
