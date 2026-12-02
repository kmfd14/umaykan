export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  MockAdminPreview,
  MockBoardPreview,
  MockDashboardPreview,
  MockRatesPreview,
} from "@/components/mock-screenshot";
import { Reveal } from "@/components/reveal";
import { DEMO_SLUG } from "@/lib/seed";

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

export default async function HomePage() {
  await connection();

  return (
    <main className="flex flex-1 flex-col bg-[color:var(--umay-ink)] text-white">
      {/* Product shell — deliberately not a villa hero */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <p className="font-heading text-xl tracking-tight">Umaykan</p>
          <nav className="flex items-center gap-4 text-sm text-white/70">
            <Link
              href="/guest"
              className="hover:text-white underline-offset-4 hover:underline"
            >
              Guest Booking
            </Link>
            {showLocalSamples ? (
              <Link
                href={`/${DEMO_SLUG}`}
                className="hover:text-white underline-offset-4 hover:underline"
              >
                Sample resort
              </Link>
            ) : null}
            <Button asChild size="sm" variant="secondary">
              <Link href="/login">Login</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(700px 320px at 15% 20%, rgba(232,213,168,0.35), transparent), radial-gradient(600px 280px at 85% 0%, rgba(11,110,107,0.45), transparent)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-28">
          <Reveal>
            <p className="text-[0.7rem] font-medium tracking-[0.28em] text-[color:var(--umay-sand)] uppercase">
              Umaykan · come over
            </p>
            <h1 className="mt-4 max-w-xl font-heading text-5xl leading-[1.05] tracking-tight text-white md:text-6xl">
              Umaykan runs the ops behind Facebook bookings
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">
              From Tagalog <em>umaykan</em> — “come over.” Ops software for
              Philippine home resorts that sell on Facebook: each client gets a
              public page, rates, terms, payment QR, and confirmation links —
              not a guest marketplace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/login">Open console</Link>
              </Button>
              {showLocalSamples ? (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href={`/${DEMO_SLUG}`}>View a resort site</Link>
                </Button>
              ) : null}
            </div>
          </Reveal>
          <Reveal variant="right" delayMs={80}>
            <div className="rounded-3xl border border-white/15 bg-white/5 p-3 backdrop-blur-sm">
              <MockDashboardPreview />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-[color:var(--umay-mist)] px-6 py-16 text-[color:var(--umay-ink)]">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="type-eyebrow text-primary">Product surface</p>
            <h2 className="type-title mt-3 max-w-2xl">
              Software for the people who own the houses
            </h2>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              Guests land on each resort’s own URL. This homepage is the
              Umaykan product — boards, ledgers, Make APIs, and admin
              onboarding.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Per-resort sites",
                body: "Each client gets /{slug} with gallery, rates, BIR seal, terms, and a book flow that waits for deposit confirmation.",
              },
              {
                title: "Owner console",
                body: "Dashboard, sticky board, accounting, pricelist, photos, payment QR, and deposit confirmation.",
              },
              {
                title: "Make-ready APIs",
                body: "Rates, bot personality, and payment-confirmed webhooks — secrets hashed per resort.",
              },
            ].map((card, i) => (
              <Reveal key={card.title} delayMs={i * 70} variant="scale">
                <div className="h-full rounded-2xl border border-border/70 bg-card p-6">
                  <h3 className="font-heading text-xl text-accent-foreground">
                    {card.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                    {card.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[color:var(--umay-foam)] px-6 py-16 text-[color:var(--umay-ink)]">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2">
          <Reveal variant="left">
            <MockBoardPreview />
          </Reveal>
          <Reveal variant="right" delayMs={60}>
            <MockRatesPreview />
          </Reveal>
          <Reveal variant="left" delayMs={40} className="lg:col-span-2">
            <div className="grid gap-8 lg:grid-cols-2">
              <MockAdminPreview />
              <div className="flex flex-col justify-center rounded-2xl border border-border/70 bg-[color:var(--umay-mist)] p-8">
                <p className="type-eyebrow text-primary">Deposit-first holds</p>
                <h2 className="type-title mt-3">
                  Guests accept terms, pay via QR, owners confirm
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  Before a stay is reserved, the resort shows its own terms and
                  payment QR. The hold sits in Inquiry until the owner confirms
                  the initial deposit — then Umaykan issues the confirmation
                  link and ledger line.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="mt-auto border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-white/60">
          <p className="font-heading text-base text-white">Umaykan</p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/guest"
              className="hover:text-white underline-offset-4 hover:underline"
            >
              Guest Booking
            </Link>
            <Link
              href="/login"
              className="hover:text-white underline-offset-4 hover:underline"
            >
              Operator login
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
