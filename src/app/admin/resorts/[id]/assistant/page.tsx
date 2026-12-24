export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { AdminResortShell } from "@/components/admin-resort-shell";
import { ResortBotAdmin } from "@/components/resort-bot-admin";
import { listBotKnowledgeFiles } from "@/lib/bot-knowledge";
import { getBotUsageSummary } from "@/lib/bot-usage";
import { getResortById, withoutClientSecrets } from "@/lib/resorts";

export default async function AdminResortAssistantPage({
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
      <AdminResortShell resort={resort} current="assistant">
        <ResortBotAdmin
          resort={withoutClientSecrets(resort)}
          knowledgeFiles={knowledgeFiles}
          usageSummary={usageSummary}
        />
      </AdminResortShell>
    </>
  );
}
