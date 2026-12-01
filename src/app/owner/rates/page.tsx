export const instant = false;

import { connection } from "next/server";
import { MockRatesPreview } from "@/components/mock-screenshot";
import { OwnerNav } from "@/components/owner-nav";
import { OwnerRatesPanel } from "@/components/owner-rates-panel";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { listRateItems } from "@/lib/rates";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerRatesPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  const rates = resort ? await listRateItems(resort.id) : [];

  return (
    <>
      <OwnerNav current="/owner/rates" resortName={resort?.name} />
      <main className="landing-band mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <Reveal>
          <h1 className="type-title">Pricelist</h1>
          <p className="type-muted mt-2">
            Live rates your Make bot reads for {resort?.name ?? "your resort"}.
          </p>
        </Reveal>
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>{resort ? <OwnerRatesPanel rates={rates} /> : null}</div>
          <Reveal variant="right" delayMs={60}>
            <MockRatesPreview />
          </Reveal>
        </div>
      </main>
    </>
  );
}
