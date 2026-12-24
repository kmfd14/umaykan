import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getIntegrationStatus } from "@/lib/integrations";

export const instant = false;

export async function GET() {
  const status = getIntegrationStatus();
  try {
    await sql("select 1 as ok");
    return NextResponse.json(
      { ok: true, databaseReachable: true, ...status },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, databaseReachable: false, ...status },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
