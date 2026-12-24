export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { AdminResortShell } from "@/components/admin-resort-shell";
import { EditResortPropertyForm } from "@/components/edit-resort-property-form";
import { listOwners } from "@/lib/admin";
import { getResortById, withoutClientSecrets } from "@/lib/resorts";

export default async function AdminResortPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const [resort, owners] = await Promise.all([
    getResortById(id),
    listOwners(),
  ]);
  if (!resort) notFound();

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <AdminResortShell resort={resort} current="property">
        <EditResortPropertyForm
          resort={withoutClientSecrets(resort)}
          owners={owners}
        />
      </AdminResortShell>
    </>
  );
}
