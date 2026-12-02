import { listBarangays } from "@/lib/psgc";

export async function GET(request: Request) {
  const city = new URL(request.url).searchParams.get("city")?.trim();
  if (!city) {
    return Response.json({ error: "city required" }, { status: 400 });
  }
  try {
    return Response.json(await listBarangays(city));
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "psgc_failed" },
      { status: 502 },
    );
  }
}
