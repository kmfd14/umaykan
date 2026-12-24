export const instant = false;

import { connection } from "next/server";
import { OwnerPaymentPanel } from "@/components/owner-payment-panel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import { getPaymentQr } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerPaymentPage() {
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
  const paymentQr = await getPaymentQr(resort.id);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="font-heading text-4xl text-accent-foreground">
          Terms & payment
        </h1>
        <p className="mt-2 text-muted-foreground">
          Edit the terms guests digitally sign, plus payment instructions and
          QR. Holds wait for your deposit confirmation after they accept.
        </p>
      </div>
      <OwnerPaymentPanel
        resort={{
          terms_and_conditions: resort.terms_and_conditions,
          payment_instructions: resort.payment_instructions,
        }}
        paymentQr={paymentQr}
      />
    </div>
  );
}
