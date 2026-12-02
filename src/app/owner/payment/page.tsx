export const instant = false;

import { connection } from "next/server";
import { OwnerNav } from "@/components/owner-nav";
import { OwnerPaymentPanel } from "@/components/owner-payment-panel";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { getPaymentQr } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerPaymentPage() {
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
  const paymentQr = await getPaymentQr(resort.id);

  return (
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/payment" resortName={resort.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <h1 className="font-heading text-4xl text-umay-lagoon-deep">
            Terms & payment
          </h1>
          <p className="mt-2 text-umay-ink/70">
            Edit the terms guests digitally sign, plus payment instructions and
            QR. Holds wait for your deposit confirmation after they accept.
          </p>
        </Reveal>
        <div className="mt-8">
          <OwnerPaymentPanel resort={resort} paymentQr={paymentQr} />
        </div>
      </main>
    </div>
  );
}
