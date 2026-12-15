import { authenticateBot } from "@/lib/bot-auth";
import { BOT_GUARDRAILS } from "@/lib/bot-prompt";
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
      bot_name: auth.bot_name ?? "",
      bot_personality: auth.bot_personality ?? "",
      bot_presentation_notes: auth.bot_presentation_notes ?? "",
      bot_faq: auth.bot_faq ?? "",
      bot_scope_notes: auth.bot_scope_notes ?? "",
      terms_and_conditions: auth.terms_and_conditions ?? "",
      payment_instructions: auth.payment_instructions ?? "",
      guardrails: BOT_GUARDRAILS,
      contact_phone: auth.contact_phone,
      facebook_url: auth.facebook_url,
      location_label: auth.location_label,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
