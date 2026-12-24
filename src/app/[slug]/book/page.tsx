export const instant = false;

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { GuestBookFlow } from "@/components/guest-book-flow";
import { PublicNav } from "@/components/public-nav";
import { getPaymentQr } from "@/lib/media";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug, toPublicResort } from "@/lib/resorts";
import { isReservedSlug } from "@/lib/slugs";

export default async function ResortBookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  if (isReservedSlug(slug)) notFound();
  const resort = await getResortBySlug(slug);
  if (!resort) notFound();

  const [rates, paymentQr] = await Promise.all([
    listActiveRateItems(resort.id),
    getPaymentQr(resort.id),
  ]);

  return (
    <main className="flex flex-1 flex-col bg-background">
      <PublicNav
        links={[
          { href: `/${resort.slug}`, label: "Back to house" },
          { href: "/guest", label: "Guest Booking" },
        ]}
      />
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <p className="type-eyebrow">{resort.location_label}</p>
        <h1 className="mt-2 font-heading text-3xl text-accent-foreground">
          Book {resort.name}
        </h1>
        <p className="type-muted mt-3 mb-6 max-w-2xl">
          Accept the house terms, send the deposit using their QR or
          instructions, then wait for the owner to confirm payment before the
          stay is reserved.
        </p>
        <GuestBookFlow
          resort={toPublicResort(resort)}
          rates={rates}
          paymentQr={paymentQr}
        />
      </div>
    </main>
  );
}
