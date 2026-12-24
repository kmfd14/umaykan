export const instant = false;

import { connection } from "next/server";
import { BirSealPanel } from "@/components/bir-seal-panel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import { getBirSeal } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerBirPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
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
  const seal = await getBirSeal(resort.id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-heading text-4xl text-accent-foreground">
          BIR seal
        </h1>
        <p className="mt-2 text-muted-foreground">
          Upload your BIR badge of seal for the public landing page. Use a
          clear scan with a transparent or white background.
        </p>
      </div>
      <BirSealPanel seal={seal} />
    </div>
  );
}
