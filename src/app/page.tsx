export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HomeFaq } from "@/components/home-faq";
import {
  MockBoardPreview,
  MockBotPreview,
  MockDashboardPreview,
  MockOnboardPreview,
  MockProductionPreview,
  MockRatesPreview,
} from "@/components/mock-screenshot";
import { Reveal } from "@/components/reveal";
import { DEMO_SLUG } from "@/lib/seed";

const OWNER_FLOW = [
  {
    title: "Onboard you",
    body: "Platform admin creates your owner account and links your resort slug.",
    visual: "onboard" as const,
  },
  {
    title: "Setup operations",
    body: "Publish rates, photos, terms, and payment QR. Run arrivals on the reservation board.",
    visual: "operations" as const,
  },
  {
    title: "Setup AI assistant",
    body: "Set bot voice and knowledge, then hand Make the API key and webhook secret.",
    visual: "bot" as const,
  },
  {
    title: "Production",
    body: "Guests book on your public page, pay the deposit, and you confirm before the stay is reserved.",
    visual: "production" as const,
  },
];

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

export default async function HomePage() {
  await connection();

  return (
    <main className="flex flex-1 flex-col bg-umay-ink text-white">
      {/* Product shell: deliberately not a villa hero */}
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <p className="font-heading text-xl tracking-tight">Umaykan</p>
          <nav className="flex items-center gap-4 text-sm text-white/70">
            <a
              href="#faq"
              className="hover:text-white underline-offset-4 hover:underline"
            >
              FAQ
            </a>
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
            <p className="text-[0.7rem] font-medium tracking-[0.28em] text-umay-sand uppercase">
              Umaykan · come over
            </p>
            <h1 className="mt-4 max-w-xl font-heading text-5xl leading-[1.05] tracking-tight text-white md:text-6xl">
              Operations software for home resorts
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">
              From Tagalog <em>umaykan</em> (“come over”). You get your own
              public page for customers, an AI assistant that can talk booking
              with them, and a console so you stay on the ops: board, deposits,
              rates, and confirmations.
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

      <section className="bg-umay-mist px-6 py-16 text-umay-ink">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="type-eyebrow text-primary">Product surface</p>
            <h2 className="type-title mt-3 max-w-2xl">
              Your page. Your assistant. Your operations.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Your public page",
                body: "Each client gets a /{slug} site with stay photos, rates, BIR seal, terms, payment QR, and a book flow that waits for deposit confirmation.",
              },
              {
                title: "Owner console",
                body: "Dashboard, sticky board, accounting, rates, photos, payment QR, and deposit confirmation so ops stay in one place.",
              },
              {
                title: "AI assistant",
                body: "Ground answers in your rates and FAQ. Make-ready APIs and webhooks connect Messenger when you are ready to go live.",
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

      <section
        id="flow"
        className="scroll-mt-8 bg-umay-foam px-6 py-16 text-umay-ink"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="type-title max-w-2xl">
              How owners go from signup to live bookings
            </h2>
          </Reveal>

          <ol className="mt-12 space-y-14">
            {OWNER_FLOW.map((step, index) => (
              <Reveal key={step.title} delayMs={index * 50}>
                <li className="grid gap-6 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-10">
                  <div className="lg:pt-2">
                    <p className="font-heading text-sm tabular-nums text-umay-lagoon">
                      {index + 1} of {OWNER_FLOW.length}
                    </p>
                    <h3 className="mt-2 font-heading text-2xl text-umay-lagoon-deep">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-umay-ink/70">
                      {step.body}
                    </p>
                  </div>
                  <div>
                    {step.visual === "onboard" ? (
                      <MockOnboardPreview />
                    ) : null}
                    {step.visual === "operations" ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        <MockBoardPreview />
                        <MockRatesPreview />
                      </div>
                    ) : null}
                    {step.visual === "bot" ? <MockBotPreview /> : null}
                    {step.visual === "production" ? (
                      <MockProductionPreview />
                    ) : null}
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="faq"
        className="scroll-mt-8 bg-umay-mist px-6 py-16 text-umay-ink"
      >
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <h2 className="type-title">Questions owners ask</h2>
          </Reveal>
          <Reveal delayMs={60}>
            <HomeFaq />
          </Reveal>
        </div>
      </section>

      <footer className="mt-auto border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-white/60">
          <p className="font-heading text-base text-white">Umaykan</p>
          <div className="flex flex-wrap gap-4">
            <a
              href="#faq"
              className="hover:text-white underline-offset-4 hover:underline"
            >
              FAQ
            </a>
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
