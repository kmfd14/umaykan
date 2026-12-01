import { authenticateBot } from "@/lib/bot-auth";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  await ensureSeeded();
  const { slug } = await context.params;
  const auth = await authenticateBot(request, slug);
  if (auth instanceof Response) return auth;

  return Response.json(
    {
      slug: auth.slug,
      name: auth.name,
      bot_personality: auth.bot_personality,
      bot_presentation_notes: auth.bot_presentation_notes,
      contact_phone: auth.contact_phone,
      facebook_url: auth.facebook_url,
      location_label: auth.location_label,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
