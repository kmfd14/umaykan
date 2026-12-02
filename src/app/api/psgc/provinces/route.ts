import { listProvinces } from "@/lib/psgc";

export async function GET(request: Request) {
  const region = new URL(request.url).searchParams.get("region")?.trim();
  if (!region) {
    return Response.json({ error: "region required" }, { status: 400 });
  }
  try {
    return Response.json(await listProvinces(region));
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "psgc_failed" },
      { status: 502 },
    );
  }
}
