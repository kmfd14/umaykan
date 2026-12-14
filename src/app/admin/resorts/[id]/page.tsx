export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { ResortBotAdmin } from "@/components/resort-bot-admin";
import { listBotKnowledgeFiles } from "@/lib/bot-knowledge";
import { getBotUsageSummary } from "@/lib/bot-usage";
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
  const [knowledgeFiles, usageSummary] = await Promise.all([
    listBotKnowledgeFiles(resort.id),
    getBotUsageSummary(resort.id),
  ]);

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
        <div>
          <p className="type-eyebrow text-primary">/{resort.slug}</p>
          <h1 className="type-title mt-2">{resort.name}</h1>
          <p className="type-muted mt-2">{resort.location_label}</p>
        </div>
        <ResortBotAdmin
          resort={resort}
          knowledgeFiles={knowledgeFiles}
          usageSummary={usageSummary}
        />
      </main>
    </>
  );
}
