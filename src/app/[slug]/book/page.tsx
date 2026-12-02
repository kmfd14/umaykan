export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestBookFlow } from "@/components/guest-book-flow";
import { Reveal } from "@/components/reveal";
import { getPaymentQr } from "@/lib/media";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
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
    <main className="flex flex-1 flex-col bg-[color:var(--bahay-mist)]">
      <div className="border-b border-border/60 bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div>
            <p className="type-eyebrow">{resort.location_label}</p>
            <h1 className="font-heading text-2xl text-accent-foreground">
              Book {resort.name}
            </h1>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link
              href="/guest"
              className="text-primary underline-offset-4 hover:underline"
            >
              Guest Booking
            </Link>
            <Link
              href={`/${resort.slug}`}
              className="text-primary underline-offset-4 hover:underline"
            >
              Back to house
            </Link>
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <Reveal>
          <p className="type-muted mb-6 max-w-2xl">
            Accept the house terms, send the deposit using their QR or
            instructions, then wait for the owner to confirm payment before the
            stay is reserved.
          </p>
        </Reveal>
        <GuestBookFlow
          resort={resort}
          rate={rates[0] ?? null}
          paymentQr={paymentQr}
        />
      </div>
    </main>
  );
}
