export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { AdminRatesEditor } from "@/components/admin-rates-editor";
import { AdminResortShell } from "@/components/admin-resort-shell";
import { listRateItems } from "@/lib/rates";
import { getResortById } from "@/lib/resorts";

export default async function AdminResortRatesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const resort = await getResortById(id);
  if (!resort) notFound();
  const rates = await listRateItems(resort.id);

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <AdminResortShell resort={resort} current="rates">
        <AdminRatesEditor rates={rates} resortId={resort.id} />
      </AdminResortShell>
    </>
  );
}
