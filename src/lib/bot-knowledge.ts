import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import type { BotKnowledgeFile } from "@/lib/types";

const ALLOWED = new Set([
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
]);
const MAX_BYTES = 5_000_000;

export async function listBotKnowledgeFiles(
  resortId: string,
): Promise<BotKnowledgeFile[]> {
  return sql<BotKnowledgeFile>(
    `select id, resort_id, filename, content_type, byte_size, status, created_at
     from bot_knowledge_files
     where resort_id = $1
     order by created_at desc`,
    [resortId],
  );
}

export async function createBotKnowledgeFile(input: {
  resortId: string;
  filename: string;
  contentType: string;
  bytes: Uint8Array;
}): Promise<BotKnowledgeFile> {
  if (!ALLOWED.has(input.contentType)) {
    throw Object.assign(new Error("unsupported_content_type"), { status: 400 });
  }
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > MAX_BYTES) {
    throw Object.assign(new Error("file_too_large"), { status: 400 });
  }
  const id = `botdoc_${nanoid(10)}`;
  const filename = input.filename.trim().slice(0, 200) || "upload";
  await sql(
    `insert into bot_knowledge_files (
      id, resort_id, filename, content_type, bytes, byte_size, status
    ) values ($1,$2,$3,$4,$5,$6,'stored')`,
    [
      id,
      input.resortId,
      filename,
      input.contentType,
      input.bytes,
      input.bytes.byteLength,
    ],
  );
  const rows = await sql<BotKnowledgeFile>(
    `select id, resort_id, filename, content_type, byte_size, status, created_at
     from bot_knowledge_files where id = $1`,
    [id],
  );
  return rows[0]!;
}

export async function deleteBotKnowledgeFile(
  id: string,
  resortId: string,
): Promise<void> {
  await sql(`delete from bot_knowledge_files where id = $1 and resort_id = $2`, [
    id,
    resortId,
  ]);
}
