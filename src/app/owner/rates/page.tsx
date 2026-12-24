export const instant = false;

import { connection } from "next/server";
import { OwnerRatesPanel } from "@/components/owner-rates-panel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import { listRateItems } from "@/lib/rates";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerRatesPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  const rates = resort ? await listRateItems(resort.id) : [];

  if (!resort) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No resort linked</EmptyTitle>
          <EmptyDescription>
            Ask a platform admin to assign a property to this owner account.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="type-title">Pricelist</h1>
        <p className="type-muted mt-2">
          Live rates your Make bot reads for {resort.name}.
        </p>
      </div>
      <OwnerRatesPanel rates={rates} />
    </div>
  );
}
