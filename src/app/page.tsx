export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { getResort } from "@/lib/bookings";
import { DEMO_CONFIRMATION_TOKEN } from "@/lib/seed";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  await connection();
  const resort = await getResort();

  return (
    <main className="flex flex-1 flex-col">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="hero-atmosphere absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(6,78,76,0.55), rgba(26,43,36,0.35)), url(${resort.hero_image_url})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
          aria-hidden
        />
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-5xl flex-col justify-end px-6 pb-16 pt-24 text-white md:pb-24">
          <p className="mb-3 text-sm uppercase tracking-[0.28em] text-[color:var(--bahay-sand)]">
            {resort.location_label}
          </p>
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-5xl leading-[1.05] md:text-7xl">
            {resort.name}
          </h1>
          <p className="mt-5 max-w-xl font-[family-name:var(--font-display)] text-2xl text-[color:var(--bahay-sand)] md:text-3xl">
            {resort.tagline}
          </p>
          <p className="mt-4 max-w-lg text-base text-white/85 md:text-lg">
            Whole-house booking. Private pool. No hotel lobby energy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="bg-[color:var(--bahay-sand)] text-[color:var(--bahay-ink)] hover:bg-white"
            >
              <a href={resort.facebook_url} target="_blank" rel="noreferrer">
                Check dates on Facebook
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/70 bg-transparent text-white hover:bg-white/10"
            >
              <Link href={`/b/${DEMO_CONFIRMATION_TOKEN}`}>
                View sample confirmation
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <h2 className="font-[family-name:var(--font-display)] text-3xl text-[color:var(--bahay-lagoon-deep)]">
          Buong bahay for your tropa
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-[color:var(--bahay-ink)]/80">
          {resort.description}
        </p>
        <div className="mt-8 flex flex-wrap gap-4 text-sm">
          <Link
            href="/dashboard"
            className="text-[color:var(--bahay-lagoon)] underline-offset-4 hover:underline"
          >
            Owner dashboard
          </Link>
          <span className="text-[color:var(--bahay-ink)]/30">·</span>
          <a
            href={`tel:${resort.contact_phone}`}
            className="text-[color:var(--bahay-lagoon)] underline-offset-4 hover:underline"
          >
            {resort.contact_phone}
          </a>
        </div>
      </section>
    </main>
  );
}
