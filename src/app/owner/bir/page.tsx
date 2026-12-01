export const instant = false;

import { connection } from "next/server";
import { BirSealPanel } from "@/components/bir-seal-panel";
import { OwnerNav } from "@/components/owner-nav";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { getBirSeal } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerBirPage() {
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
  const seal = await getBirSeal(resort.id);

  return (
    <div className="min-h-full bg-[color:var(--bahay-mist)]">
      <OwnerNav current="/owner/bir" resortName={resort.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <h1 className="font-heading text-4xl text-[color:var(--bahay-lagoon-deep)]">
            BIR seal
          </h1>
          <p className="mt-2 text-[color:var(--bahay-ink)]/70">
            Upload your BIR badge of seal for the public landing page. Dummy
            guidance: use a clear scan with transparent or white background.
          </p>
        </Reveal>
        <div className="mt-8">
          <BirSealPanel seal={seal} />
        </div>
      </main>
    </div>
  );
}
