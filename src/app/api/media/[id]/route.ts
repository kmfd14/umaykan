import { getMediaBytes } from "@/lib/media";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await ensureSeeded();
  const { id } = await context.params;
  const asset = await getMediaBytes(id);
  if (!asset) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  return new Response(Buffer.from(asset.bytes), {
    headers: {
      "content-type": asset.content_type,
      "cache-control": "public, max-age=86400",
    },
  });
}
