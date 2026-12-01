export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DEMO_CONFIRMATION_TOKEN, DEMO_SLUG } from "@/lib/seed";

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

export default async function HomePage() {
  await connection();

  return (
    <main className="flex flex-1 flex-col">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="hero-atmosphere absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(125deg, rgba(6,78,76,0.72), rgba(26,43,36,0.45)), url(https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2400&q=80)",
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
          aria-hidden
        />
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-5xl flex-col justify-end px-6 pb-16 pt-24 text-white md:pb-24">
          <p className="mb-4 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
            Philippines home resorts
          </p>
          <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight text-white md:text-7xl">
            BahayLink
          </h1>
          <p className="mt-5 max-w-xl font-heading text-2xl leading-snug tracking-tight text-secondary md:text-3xl">
            Booking ops for private-pool stays — not another marketplace.
          </p>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85 md:text-lg">
            Confirmation links for guests. Boards and peso ledgers for owners.
            Live rates for your Facebook bot.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {showLocalSamples ? (
              <>
                <Button asChild size="lg" variant="secondary">
                  <Link href={`/${DEMO_SLUG}`}>See sample resort</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href={`/b/${DEMO_CONFIRMATION_TOKEN}`}>
                    Sample confirmation
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild size="lg" variant="secondary">
                <Link href="/login">Operator login</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-6 py-16">
        <h2 className="type-title">Built for FB-first home resorts</h2>
        <p className="type-body text-muted-foreground text-lg">
          Guests still message on Facebook. BahayLink catches the deposit,
          issues a shareable confirmation, and keeps owners on one board for
          arrivals, balances, and rates.
        </p>
        <Separator />
        <p className="type-muted">
          Operators: ask for a platform admin invite, then log in to manage your
          resorts.
        </p>
      </section>

      <footer className="mt-auto border-t border-border/60 px-6 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="type-muted">BahayLink</p>
          <Link
            href="/login"
            className="type-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            Login
          </Link>
        </div>
      </footer>
    </main>
  );
}
