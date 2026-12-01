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
import { ParallaxHero } from "@/components/parallax-hero";
import { Reveal } from "@/components/reveal";
import { DEMO_CONFIRMATION_TOKEN, DEMO_SLUG } from "@/lib/seed";

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

const STEPS = [
  {
    title: "Guest chats on Facebook",
    body: "Your Make bot answers availability in your voice, quotes live rates, and collects the deposit proof.",
  },
  {
    title: "Payment lands in BahayLink",
    body: "A confirmed webhook creates the booking, ledger line, and a shareable confirmation link for the guest.",
  },
  {
    title: "Owners run the house",
    body: "Board, arrivals, balances, photos, and BIR seal — one console per resort, no marketplace noise.",
  },
];

const ABOUT = [
  {
    title: "Not a marketplace",
    body: "BahayLink is ops software for your clients. Guests never browse a catalog of other villas here.",
  },
  {
    title: "Built for PH stays",
    body: "Pesos, Asia/Manila calendars, GCash-friendly ledgers, and Facebook-first guest habits.",
  },
  {
    title: "You keep the relationship",
    body: "Platform admins onboard resorts and tune bot personality. Owners own pricing and property photos.",
  },
];

export default async function HomePage() {
  await connection();

  return (
    <main className="flex flex-1 flex-col">
      <ParallaxHero backgroundUrl="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2400&q=80">
        <div className="mx-auto flex min-h-[100svh] max-w-5xl flex-col justify-end px-6 pb-16 pt-24 text-white md:pb-24">
          <Reveal>
            <p className="mb-4 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
              Philippines home resorts
            </p>
            <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight text-white md:text-7xl">
              BahayLink
            </h1>
            <p className="mt-5 max-w-xl font-heading text-2xl leading-snug tracking-tight text-secondary md:text-3xl">
              Booking ops for private-pool stays — not another marketplace.
            </p>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-white/90 md:text-lg">
              Confirmation links for guests. Boards and peso ledgers for owners.
              Live rates and personality for your Facebook bot.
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
          </Reveal>
        </div>
      </ParallaxHero>

      <section className="landing-band px-6 py-14 md:py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="type-eyebrow text-primary">How it flows</p>
            <h2 className="type-title mt-3 max-w-2xl">
              From Facebook chat to check-out without losing the tropa energy
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delayMs={i * 90}>
                <p className="font-heading text-5xl text-primary/55">{i + 1}</p>
                <h3 className="mt-2 font-heading text-xl">{step.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-foreground/75">
                  {step.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-14 md:py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2">
          <Reveal variant="left">
            <p className="type-eyebrow text-primary">Owner console</p>
            <h2 className="type-title mt-3">
              A modern ops desk that still feels like a bahay
            </h2>
            <p className="type-body mt-4 text-muted-foreground text-lg">
              Arrivals today, sticky-note boards, and live rates your Make
              scenario reads — scroll to watch the panels ease into place.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              <li>· Manila-dated arrivals and open balances</li>
              <li>· Post-it board from inquiry → check-out</li>
              <li>· Photo gallery + BIR seal for the public page</li>
            </ul>
          </Reveal>
          <div className="grid gap-6">
            <Reveal variant="right" delayMs={40}>
              <div className="float-soft">
                <MockDashboardPreview />
              </div>
            </Reveal>
            <Reveal variant="right" delayMs={120}>
              <MockBoardPreview />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="landing-band px-6 py-14 md:py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2">
          <Reveal variant="left" className="order-2 space-y-6 lg:order-1">
            <MockRatesPreview />
            <MockAdminPreview />
          </Reveal>
          <Reveal variant="right" className="order-1 lg:order-2">
            <p className="type-eyebrow text-primary">Admin + Make</p>
            <h2 className="type-title mt-3">
              You onboard the client. The bot speaks their house.
            </h2>
            <p className="type-body mt-4 text-muted-foreground text-lg">
              Platform admins create owners, attach resorts, rotate webhook
              secrets, and write presentation notes — dense ops UI that still
              breathes.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="px-6 py-14 md:py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="type-eyebrow text-primary">About BahayLink</p>
            <h2 className="type-title mt-3">What this platform is for</h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ABOUT.map((item, i) => (
              <Reveal key={item.title} delayMs={i * 80} variant="scale">
                <div className="rounded-2xl bg-card p-6 ring-1 ring-border/70">
                  <h3 className="font-heading text-xl">{item.title}</h3>
                  <p className="mt-3 text-base leading-relaxed text-foreground/75">
                    {item.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delayMs={120}>
            <p className="type-body mt-10 max-w-3xl text-muted-foreground text-lg">
              Built around Silong-style private pools in Sta. Rosa — whole-house
              tropa bookings, grill yards, and quiet cul-de-sacs — then scaled
              for every home resort you onboard.
            </p>
          </Reveal>
        </div>
      </section>

      <footer className="mt-auto border-t border-border/60 px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-heading text-lg">BahayLink</p>
            <p className="type-muted">PH home-resort booking ops</p>
          </div>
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
