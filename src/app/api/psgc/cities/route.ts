import { listCities } from "@/lib/psgc";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const region = url.searchParams.get("region")?.trim();
  const province = url.searchParams.get("province")?.trim() || undefined;
  if (!region) {
    return Response.json({ error: "region required" }, { status: 400 });
  }
  try {
    return Response.json(
      await listCities({ regionCode: region, provinceCode: province }),
    );
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "psgc_failed" },
      { status: 502 },
    );
  }
}
