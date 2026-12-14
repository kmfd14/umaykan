export const instant = false;

import { connection } from "next/server";
import { OwnerNav } from "@/components/owner-nav";
import { OwnerRatesPanel } from "@/components/owner-rates-panel";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { listMediaAssets } from "@/lib/media";
import { listRateItems } from "@/lib/rates";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerRatesPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  const [rates, media] = resort
    ? await Promise.all([
        listRateItems(resort.id),
        listMediaAssets(resort.id),
      ])
    : [[], []];

  return (
    <>
      <OwnerNav current="/owner/rates" resortName={resort?.name} />
      <main className="landing-band mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <Reveal>
          <h1 className="type-title">Rates</h1>
        </Reveal>
        {resort ? (
          <OwnerRatesPanel
            rates={rates}
            media={media}
            resortId={resort.id}
          />
        ) : null}
      </main>
    </>
  );
}
