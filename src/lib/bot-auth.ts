import { sql } from "@/lib/db";
import { verifyToken } from "@/lib/secrets";
import type { Resort } from "@/lib/types";

function bearer(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || null;
}

export async function authenticateBot(
  request: Request,
  slug: string,
): Promise<Resort | Response> {
  const rows = await sql<Resort>(
    `select * from resort where slug = $1 limit 1`,
    [slug],
  );
  const resort = rows[0];
  if (!resort || !resort.active) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (!resort.bot_api_key_hash) {
    return Response.json({ error: "bot_key_not_configured" }, { status: 503 });
  }
  const token = bearer(request);
  if (!token || !verifyToken(token, resort.bot_api_key_hash)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return resort;
}

export function assertResortWebhookAuth(
  resort: { webhook_secret_hash: string },
  bearerToken: string | null,
): "ok" | "misconfigured" | "unauthorized" {
  if (!resort.webhook_secret_hash) return "misconfigured";
  if (!bearerToken || !verifyToken(bearerToken, resort.webhook_secret_hash)) {
    return "unauthorized";
  }
  return "ok";
}

export function extractBearer(request: Request): string | null {
  return bearer(request);
}
