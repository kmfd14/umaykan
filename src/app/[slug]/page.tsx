export const instant = false;

import { connection } from "next/server";
import type { Metadata } from "next";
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
import { PhotoCarousel } from "@/components/photo-carousel";
import { Reveal } from "@/components/reveal";
import { StayGallery } from "@/components/stay-gallery";
import { getBirSeal, listMediaAssets } from "@/lib/media";
import { unitTypeLabel } from "@/lib/rate-labels";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { listPublishedReviews } from "@/lib/reviews";
import { isReservedSlug } from "@/lib/slugs";
import { stayFactLines } from "@/lib/stay-details";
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
    body: "No shared lobby. Bedrooms, kitchen, and living room are yours for the stay.",
  },
  {
    title: "Quiet cul-de-sac",
    body: "Easy Grab drop-off, parking for two cars, walkable sari-sari for ice.",
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedSlug(slug)) return {};
  const resort = await getResortBySlug(slug);
  if (!resort) return {};
  const media = await listMediaAssets(resort.id);
  const hero = media.find((m) => m.section === "hero");
  const ogImage = hero
    ? `/api/media/${hero.id}`
    : resort.hero_image_url || undefined;
  return {
    title: `${resort.name} · ${resort.location_label}`,
    description:
      resort.tagline ||
      resort.description.slice(0, 160) ||
      `Book ${resort.name}`,
    openGraph: {
      title: resort.name,
      description: resort.tagline || resort.description.slice(0, 140),
      images: ogImage ? [{ url: ogImage }] : undefined,
      type: "website",
    },
  };
}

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
  const stays = rates.filter((r) => r.kind !== "addon");
  const addons = rates.filter((r) => r.kind === "addon");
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
              A whole-house staycation made for barkada weekends: private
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
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <Reveal variant="left">
            <p className="type-eyebrow text-primary">The stay</p>
            <h2 className="type-title mt-3">About this stay</h2>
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
              <dl className="mt-4 divide-y divide-border/60">
                {[
                  { label: "Guests", detail: "Up to 12, whole villa only" },
                  { label: "Check-in", detail: "2:00 PM" },
                  { label: "Check-out", detail: "12:00 NN (Manila)" },
                  { label: "Deposit", detail: "GCash or bank transfer" },
                  { label: "Balance", detail: "Due on arrival" },
                  { label: "Quiet hours", detail: "After 10 PM for neighbors" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[7.5rem_1fr] gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8.5rem_1fr]"
                  >
                    <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      {row.label}
                    </dt>
                    <dd className="text-sm leading-snug text-foreground">
                      {row.detail}
                    </dd>
                  </div>
                ))}
              </dl>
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
              <h2 className="type-title">Inside the stay</h2>
              <p className="type-muted mt-2">
                Tap a photo to open the full gallery.
              </p>
            </Reveal>
            <Reveal delayMs={40}>
              <StayGallery
                resortName={resort.name}
                photos={gallery.map((m) => ({
                  id: m.id,
                  title: m.title || undefined,
                }))}
              />
            </Reveal>
          </div>
        </section>
      ) : null}

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="type-title">Rooms and villas</h2>
            <p className="type-muted mt-2">
              Pick a stay that fits your barkada. Weekday and weekend prices.
            </p>
          </Reveal>
          <div
            className={`mt-8 grid gap-5 ${stays.length === 1 ? "md:grid-cols-1 max-w-xl" : "md:grid-cols-2"}`}
          >
            {stays.map((rate, i) => {
              const linked = media.filter((m) => m.rate_item_id === rate.id);
              const stayPhotos =
                linked.length > 0
                  ? linked
                  : gallery[0]
                    ? [gallery[0]]
                    : [];
              return (
                <Reveal key={rate.id} delayMs={i * 80}>
                  <Card className="overflow-hidden rounded-[1.5rem] border-border/60 py-0">
                    {stayPhotos.length > 0 ? (
                      <PhotoCarousel
                        photos={stayPhotos.map((m) => ({
                          id: m.id,
                          title: m.title,
                        }))}
                        alt={rate.name}
                        roundedClass="rounded-none"
                        aspectClass="aspect-[16/10]"
                      />
                    ) : null}
                    <CardHeader>
                      <p className="text-xs tracking-wide text-muted-foreground uppercase">
                        {unitTypeLabel(rate.unit_type)}
                      </p>
                      <CardTitle className="font-heading text-xl text-umay-lagoon-deep">
                        {rate.name}
                      </CardTitle>
                      <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                        {stayFactLines(rate).map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 pb-6 text-sm">
                      <div className="grid grid-cols-2 overflow-hidden rounded-xl bg-umay-mist ring-1 ring-border/60">
                        <div className="px-3 py-3">
                          <p className="text-[0.65rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Weekday
                          </p>
                          <p className="mt-1 font-heading text-xl text-umay-lagoon-deep tabular-nums">
                            {formatPhp(rate.weekday_rate_centavos)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            per night
                          </p>
                        </div>
                        <div className="border-l border-border/60 bg-card/50 px-3 py-3">
                          <p className="text-[0.65rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                            Weekend
                          </p>
                          <p className="mt-1 font-heading text-xl text-umay-lagoon-deep tabular-nums">
                            {formatPhp(rate.weekend_rate_centavos)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            per night
                          </p>
                        </div>
                      </div>
                      <Button asChild className="w-fit">
                        <Link href={`/${resort.slug}/book?stay=${rate.id}`}>
                          Book this stay
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </Reveal>
              );
            })}
          </div>

          {addons.length > 0 ? (
            <div className="mt-12">
              <Reveal>
                <h3 className="font-heading text-2xl">Extras</h3>
                <p className="type-muted mt-1">
                  Optional add-ons you can tack onto your stay.
                </p>
              </Reveal>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {addons.map((addon) => (
                  <div
                    key={addon.id}
                    className="rounded-2xl border border-border/60 bg-card px-4 py-3"
                  >
                    <p className="font-medium">{addon.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatPhp(addon.weekday_rate_centavos)}
                      {addon.description ? ` · ${addon.description}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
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
              Umaykan
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
