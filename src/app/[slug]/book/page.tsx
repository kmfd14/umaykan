export const instant = false;

import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestBookFlow } from "@/components/guest-book-flow";
import { Reveal } from "@/components/reveal";
import { getPaymentQr, listMediaAssets } from "@/lib/media";
import { listActiveAddons, listActiveStays } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { isReservedSlug } from "@/lib/slugs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedSlug(slug)) return {};
  const resort = await getResortBySlug(slug);
  if (!resort) return {};
  return {
    title: `Book ${resort.name}`,
    description:
      resort.tagline ||
      `Reserve a stay at ${resort.name} in ${resort.location_label}.`,
    openGraph: {
      title: `Book ${resort.name}`,
      description: resort.tagline || resort.description.slice(0, 140),
      type: "website",
    },
  };
}

export default async function ResortBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ stay?: string }>;
}) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  if (isReservedSlug(slug)) notFound();
  const resort = await getResortBySlug(slug);
  if (!resort) notFound();

  const [stays, addons, media, paymentQr] = await Promise.all([
    listActiveStays(resort.id),
    listActiveAddons(resort.id),
    listMediaAssets(resort.id),
    getPaymentQr(resort.id),
  ]);
  const gallery = media.filter(
    (m) => m.section !== "bir_seal" && m.section !== "payment_qr",
  );

  return (
    <main className="flex flex-1 flex-col bg-umay-mist">
      <div className="border-b border-border/60 bg-card/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              {resort.location_label}
            </p>
            <h1 className="font-heading text-2xl text-accent-foreground">
              Book {resort.name}
            </h1>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link
              href="/guest"
              className="text-primary underline-offset-4 hover:underline"
            >
              Find a booking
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
      <div className="mx-auto w-full max-w-6xl px-6 py-10">
        <Reveal>
          <p className="type-muted mb-8 max-w-2xl">
            Pick your room or villa, add extras if you like, accept the house
            terms, then send the deposit. The owner confirms before your stay
            is reserved.
          </p>
        </Reveal>
        <GuestBookFlow
          resort={resort}
          stays={stays}
          addons={addons}
          media={gallery}
          paymentQr={paymentQr}
          initialStayId={query.stay ?? null}
        />
      </div>
    </main>
  );
}
