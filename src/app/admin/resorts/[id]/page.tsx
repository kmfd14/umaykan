export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ResortBotAdmin } from "@/components/resort-bot-admin";
import { getResortById } from "@/lib/resorts";

export default async function AdminResortDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const resort = await getResortById(id);
  if (!resort) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <p className="type-eyebrow text-primary">/{resort.slug}</p>
        <h1 className="type-title mt-2">{resort.name}</h1>
        <p className="type-muted mt-2">{resort.location_label}</p>
      </div>
      <ResortBotAdmin
        resort={{
          id: resort.id,
          bot_personality: resort.bot_personality,
          bot_presentation_notes: resort.bot_presentation_notes,
          botConfigured: Boolean(resort.bot_api_key_hash),
          webhookConfigured: Boolean(resort.webhook_secret_hash),
        }}
      />
    </div>
  );
}
