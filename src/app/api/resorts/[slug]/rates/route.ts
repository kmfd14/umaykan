import { authenticateBot } from "@/lib/bot-auth";
import { ensureSeeded } from "@/lib/seed";
import { listActiveRateItems } from "@/lib/rates";
import { centavosToPesos } from "@/lib/money";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const { slug } = await context.params;
  const auth = await authenticateBot(request, slug);
  if (auth instanceof Response) return auth;

  const rates = await listActiveRateItems(auth.id);
  return Response.json(
    {
      resort: {
        name: auth.name,
        slug: auth.slug,
        currency: auth.currency || "PHP",
      },
      rates: rates.map((r) => ({
        id: r.id,
        name: r.name,
        capacity: r.capacity,
        area_sqm: r.area_sqm,
        units_count: r.kind === "stay" ? r.units_count : undefined,
        extra_pax_max: r.kind === "stay" ? r.extra_pax_max : undefined,
        extra_pax_fee:
          r.kind === "stay"
            ? centavosToPesos(r.extra_pax_fee_centavos)
            : undefined,
        extra_bed_addon_id:
          r.kind === "stay" ? r.extra_bed_addon_id : undefined,
        weekday_rate: centavosToPesos(r.weekday_rate_centavos),
        weekend_rate: centavosToPesos(r.weekend_rate_centavos),
        description: r.description,
        kind: r.kind,
        unit_type: r.unit_type,
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
