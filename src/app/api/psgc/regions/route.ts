import { listRegions } from "@/lib/psgc";

export async function GET() {
  try {
    return Response.json(await listRegions());
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "psgc_failed" },
      { status: 502 },
    );
  }
}
