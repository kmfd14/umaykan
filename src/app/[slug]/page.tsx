export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ParallaxHero } from "@/components/parallax-hero";
import { Reveal } from "@/components/reveal";
import { getBirSeal, listMediaAssets } from "@/lib/media";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { listPublishedReviews } from "@/lib/reviews";
import { isReservedSlug } from "@/lib/slugs";
import { formatPhp } from "@/lib/money";

const DUMMY_AMENITIES = [
  {
    title: "Private pool",
    body: "Salt-friendly lounge chairs, shallow step for kids, night lights for tropa photos.",
  },
  {
    title: "Grill-ready yard",
    body: "Charcoal grill, outdoor sink, and a long table that seats the whole barkada.",
  },
  {
    title: "Whole house",
    body: "No shared lobby — bedrooms, kitchen, and living room are yours for the stay.",
  },
  {
    title: "Quiet cul-de-sac",
    body: "Easy Grab drop-off, parking for two cars, walkable sari-sari for ice.",
  },
];

export default async function ResortPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  if (isReservedSlug(slug)) notFound();
  const resort = await getResortBySlug(slug);
  if (!resort) notFound();

  const [rates, reviews, media, birSeal] = await Promise.all([
    listActiveRateItems(resort.id),
    listPublishedReviews(resort.id),
    listMediaAssets(resort.id),
    getBirSeal(resort.id),
  ]);
  const gallery = media.filter(
    (m) =>
      m.section !== "hero" &&
      m.section !== "bir_seal" &&
      m.section !== "payment_qr",
  );
  const heroMedia = media.find((m) => m.section === "hero");
  const heroUrl = heroMedia
    ? `/api/media/${heroMedia.id}`
    : resort.hero_image_url;

  return (
    <main className="flex flex-1 flex-col">
      <ParallaxHero backgroundUrl={heroUrl} minHeightClass="min-h-[78svh]">
        <div className="mx-auto flex min-h-[78svh] max-w-5xl flex-col justify-end px-6 pb-14 pt-20 text-white">
          <Reveal>
            <p className="mb-3 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
              {resort.location_label}
            </p>
            <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight text-white drop-shadow-sm md:text-6xl">
              {resort.name}
            </h1>
            <p className="mt-4 max-w-xl font-heading text-2xl leading-snug text-secondary">
              {resort.tagline}
            </p>
            <p className="mt-4 max-w-lg text-base text-white/90">
              A whole-house staycation made for barkada weekends — private
              water, long meals, and no hotel lobby energy.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href={`/${resort.slug}/book`}>Book this house</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <a href={resort.facebook_url} target="_blank" rel="noreferrer">
                  Message on Facebook
                </a>
              </Button>
            </div>
          </Reveal>
        </div>
      </ParallaxHero>

      <section className="landing-band px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <Reveal variant="left">
            <p className="type-eyebrow text-primary">The stay</p>
            <h2 className="type-title mt-3">About this house</h2>
            <p className="type-body mt-4 text-muted-foreground text-lg">
              {resort.description}
            </p>
            <p className="type-body mt-4 text-muted-foreground">
              Mornings start slow by the pool, afternoons are for inihaw, nights
              stay cool under the acacia. House rules and inclusions are
              confirmed in Facebook chat before deposit.
            </p>
          </Reveal>
          <Reveal variant="right" delayMs={80}>
            <div className="rounded-2xl bg-card p-6 ring-1 ring-border/70">
              <p className="type-label">Good to know</p>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <li>· Max 12 guests · whole villa only</li>
                <li>· Check-in 2:00 PM · check-out 12:00 NN (Manila)</li>
                <li>· Deposit via GCash / bank · balance on arrival</li>
                <li>· Quiet hours after 10 PM for neighbors</li>
              </ul>
              {birSeal ? (
                <div className="mt-6 border-t border-border/60 pt-5">
                  <p className="type-label">Registered business</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${birSeal.id}`}
                    alt="BIR badge of seal"
                    className="mt-3 max-h-28 w-auto object-contain"
                  />
                </div>
              ) : null}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="type-title">Inside & around</h2>
            <p className="type-muted mt-2 max-w-2xl text-base">
              What guests ask about most before they book.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {DUMMY_AMENITIES.map((item, i) => (
              <Reveal key={item.title} delayMs={i * 70} variant="scale">
                <div className="rounded-2xl bg-card p-5 ring-1 ring-border/60">
                  <h3 className="font-heading text-xl">{item.title}</h3>
                  <p className="type-muted mt-2">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {gallery.length > 0 ? (
        <section className="landing-band px-6 py-16">
          <div className="mx-auto max-w-5xl">
            <Reveal>
              <h2 className="type-title">Inside the house</h2>
            </Reveal>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {gallery.map((asset, i) => (
                <Reveal key={asset.id} delayMs={(i % 3) * 60} variant="scale">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${asset.id}`}
                    alt={asset.title || asset.section}
                    className="aspect-video w-full rounded-2xl object-cover shadow-sm"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="type-title">Rates</h2>
            <p className="type-muted mt-2">
              Weekday vs weekend — amounts shown as the bot will quote them.
            </p>
          </Reveal>
          <div
            className={`mt-8 grid gap-4 ${rates.length === 1 ? "md:grid-cols-1 max-w-xl" : "md:grid-cols-2"}`}
          >
            {rates.map((rate, i) => (
              <Reveal key={rate.id} delayMs={i * 80}>
                <Card className="rounded-2xl">
                  <CardHeader>
                    <CardTitle className="font-heading text-xl">
                      {rate.name}
                    </CardTitle>
                    <CardDescription>
                      Up to {rate.capacity} guests
                      {rate.description ? ` · ${rate.description}` : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-1 text-sm">
                    <p>
                      Weekday{" "}
                      <span className="font-medium">
                        {formatPhp(rate.weekday_rate_centavos)}
                      </span>
                    </p>
                    <p>
                      Weekend{" "}
                      <span className="font-medium">
                        {formatPhp(rate.weekend_rate_centavos)}
                      </span>
                    </p>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-band px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="type-title">Guest reviews</h2>
          </Reveal>
          {reviews.length === 0 ? (
            <Reveal delayMs={60}>
              <p className="type-muted mt-4 max-w-2xl">
                Reviews appear after checked-out stays. Guests leave feedback
                from their confirmation link once the booking is marked
                checked out.
              </p>
            </Reveal>
          ) : (
            <div className="mt-6 flex flex-col gap-4">
              {reviews.map((review, i) => (
                <Reveal key={review.id} delayMs={i * 70}>
                  <Card className="rounded-2xl">
                    <CardHeader>
                      <CardTitle className="text-base">
                        {review.guest_display_name}
                      </CardTitle>
                      <CardDescription>{review.rating}/5</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="type-body">{review.body}</p>
                    </CardContent>
                  </Card>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="mt-auto border-t px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-heading text-lg">{resort.name}</p>
            <p className="type-muted">{resort.contact_phone}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link
              href="/guest"
              className="text-primary underline-offset-4 hover:underline"
            >
              Guest Booking
            </Link>
            <Link
              href="/"
              className="type-muted underline-offset-4 hover:underline"
            >
              BahayLink
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
