import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/lib/integrations";

export const instant = false;

export async function GET() {
  const status = getIntegrationStatus();
  return NextResponse.json({
    ok: true,
    ...status,
  });
}
