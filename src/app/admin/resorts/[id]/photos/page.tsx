export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminMediaEditor } from "@/components/admin-media-editor";
import { AdminNav } from "@/components/admin-nav";
import { AdminResortShell } from "@/components/admin-resort-shell";
import { listMediaAssets } from "@/lib/media";
import { listActiveStays } from "@/lib/rates";
import { getResortById } from "@/lib/resorts";

export default async function AdminResortPhotosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const resort = await getResortById(id);
  if (!resort) notFound();
  const [assets, stays] = await Promise.all([
    listMediaAssets(resort.id),
    listActiveStays(resort.id),
  ]);

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <AdminResortShell resort={resort} current="photos">
        <AdminMediaEditor
          assets={assets}
          stays={stays}
          resortId={resort.id}
        />
      </AdminResortShell>
    </>
  );
}
