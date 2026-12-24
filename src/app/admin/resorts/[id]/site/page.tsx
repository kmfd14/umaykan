export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { AdminResortShell } from "@/components/admin-resort-shell";
import { AdminSiteContentEditor } from "@/components/admin-site-content-editor";
import { getResortById, withoutClientSecrets } from "@/lib/resorts";

export default async function AdminResortPublicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const resort = await getResortById(id);
  if (!resort) notFound();

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <AdminResortShell resort={resort} current="page">
        <AdminSiteContentEditor resort={withoutClientSecrets(resort)} />
      </AdminResortShell>
    </>
  );
}
