export const instant = false;

import { connection } from "next/server";
import { OwnerMediaPanel } from "@/components/owner-media-panel";
import { OwnerNav } from "@/components/owner-nav";
import { requireRole } from "@/lib/auth";
import { listMediaAssets } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerMediaPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <div className="p-8">
        <p>No resort linked to this owner yet.</p>
      </div>
    );
  }
  const assets = await listMediaAssets(resort.id);

  return (
    <div className="min-h-full bg-[color:var(--bahay-mist)]">
      <OwnerNav current="/owner/media" resortName={resort.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl text-[color:var(--bahay-lagoon-deep)]">
          Photos
        </h1>
        <p className="mt-2 text-[color:var(--bahay-ink)]/70">
          Facility and room shots shown on your public page.
        </p>
        <div className="mt-8">
          <OwnerMediaPanel assets={assets} />
        </div>
      </main>
    </div>
  );
}
