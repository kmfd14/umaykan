export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DEMO_SLUG } from "@/lib/seed";

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

export default async function HomePage() {
  await connection();

  const publicLinks = [
    { href: "/guest", label: "Guest Booking" },
    ...(showLocalSamples
      ? [{ href: `/${DEMO_SLUG}`, label: "Sample resort" }]
      : []),
    { href: "/login", label: "Login" },
  ];

  return (
    <main className="flex flex-1 flex-col bg-background">
      <PublicNav links={publicLinks} />

      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="type-eyebrow text-primary">Umaykan · come over</p>
          <h1 className="mt-4 max-w-3xl font-heading text-5xl leading-[1.05] tracking-tight text-accent-foreground md:text-6xl">
            Ops for Philippine home resorts that sell on Facebook
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            From Tagalog <em>umaykan</em> (“come over”). Each client gets a
            public page, rates, terms, payment QR, and confirmation links.
            Guests do not browse a marketplace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/login">Open console</Link>
            </Button>
            {showLocalSamples ? (
              <Button asChild size="lg" variant="outline">
                <Link href={`/${DEMO_SLUG}`}>View a resort site</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="px-6 pb-16">
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
          {[
            {
              title: "Per-resort sites",
              body: "Each client gets /{slug} with gallery, rates, BIR seal, terms, and a book flow that waits for deposit confirmation.",
            },
            {
              title: "Owner console",
              body: "Dashboard, reservation board, accounting, pricelist, photos, payment QR, and deposit confirmation.",
            },
            {
              title: "Make-ready APIs",
              body: "Rates, bot personality, and payment-confirmed webhooks, with secrets hashed per resort.",
            },
          ].map((card) => (
            <Card key={card.title} className="rounded-3xl">
              <CardHeader>
                <CardTitle className="font-heading text-xl">
                  {card.title}
                </CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {card.body}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-6 pb-20">
        <Card className="mx-auto max-w-6xl rounded-3xl">
          <CardHeader className="gap-3 p-8">
            <p className="type-eyebrow text-primary">Deposit-first holds</p>
            <CardTitle className="font-heading text-3xl">
              Guests accept terms, pay via QR, owners confirm
            </CardTitle>
            <CardDescription className="max-w-3xl text-base leading-relaxed">
              Before a stay is reserved, the resort shows its own terms and
              payment QR. The hold sits in Inquiry until the owner confirms the
              initial deposit. Then Umaykan issues the confirmation link and
              ledger line.
            </CardDescription>
            <div className="pt-2">
              <Button asChild variant="secondary">
                <Link href="/guest">Find a booking</Link>
              </Button>
            </div>
          </CardHeader>
        </Card>
      </section>

      <footer className="mt-auto px-6 pb-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-full border border-border/70 bg-card px-5 py-3 text-sm text-muted-foreground">
          <p className="font-heading text-base text-accent-foreground">
            Umaykan
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="sm" variant="ghost">
              <Link href="/guest">Guest Booking</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link href="/login">Operator login</Link>
            </Button>
          </div>
        </div>
      </footer>
    </main>
  );
}
