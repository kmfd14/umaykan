export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getResort } from "@/lib/bookings";
import { DEMO_CONFIRMATION_TOKEN } from "@/lib/seed";

export default async function HomePage() {
  await connection();
  const resort = await getResort();

  return (
    <main className="flex flex-1 flex-col">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="hero-atmosphere absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(6,78,76,0.58), rgba(26,43,36,0.38)), url(${resort.hero_image_url})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
          aria-hidden
        />
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-5xl flex-col justify-end px-6 pb-16 pt-24 text-white md:pb-24">
          <p className="mb-4 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
            {resort.location_label}
          </p>
          <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight text-white md:text-7xl">
            {resort.name}
          </h1>
          <p className="mt-5 max-w-xl font-heading text-2xl leading-snug tracking-tight text-secondary md:text-3xl">
            {resort.tagline}
          </p>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85 md:text-lg">
            Whole-house booking. Private pool. No hotel lobby energy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <a href={resort.facebook_url} target="_blank" rel="noreferrer">
                Check dates on Facebook
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href={`/b/${DEMO_CONFIRMATION_TOKEN}`}>
                View sample confirmation
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-6 py-16">
        <h2 className="type-title">Buong bahay for your tropa</h2>
        <p className="type-body text-muted-foreground text-lg">
          {resort.description}
        </p>
        <Separator />
        <p className="type-muted">
          Call{" "}
          <a
            href={`tel:${resort.contact_phone}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {resort.contact_phone}
          </a>
        </p>
      </section>

      <footer className="mt-auto border-t border-border/60 px-6 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="type-muted">BahayLink</p>
          <Link
            href="/owner/login"
            className="type-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            Staff login
          </Link>
        </div>
      </footer>
    </main>
  );
}
