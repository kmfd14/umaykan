export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicNav } from "@/components/public-nav";
import { SiteHero } from "@/components/site-hero";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getBirSeal, listMediaAssets } from "@/lib/media";
import { listActiveRateItems } from "@/lib/rates";
import { getResortBySlug } from "@/lib/resorts";
import { listPublishedReviews } from "@/lib/reviews";
import { isReservedSlug } from "@/lib/slugs";
import { formatPhp } from "@/lib/money";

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
  const maxGuests = rates.reduce((max, rate) => Math.max(max, rate.capacity), 0);

  return (
    <main className="flex flex-1 flex-col">
      <div className="absolute inset-x-0 top-0 z-30">
        <PublicNav
          tone="dark"
          links={[
            { href: "/guest", label: "Guest Booking" },
            { href: `/${resort.slug}/book`, label: "Book" },
          ]}
        />
      </div>
      <SiteHero backgroundUrl={heroUrl} minHeightClass="min-h-[78svh]">
        <div className="mx-auto flex min-h-[78svh] max-w-5xl flex-col justify-end px-6 pb-14 pt-28 text-white">
          <p className="mb-3 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
            {resort.location_label}
          </p>
          <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight text-white md:text-6xl">
            {resort.name}
          </h1>
          <p className="mt-4 max-w-xl font-heading text-2xl leading-snug text-secondary">
            {resort.tagline}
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
        </div>
      </SiteHero>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="type-eyebrow text-primary">The stay</p>
            <h2 className="type-title mt-3">About this house</h2>
            <p className="type-body mt-4 text-lg text-muted-foreground">
              {resort.description}
            </p>
          </div>
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Good to know</CardTitle>
              <CardDescription>
                Confirmed in Facebook chat before deposit.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
              {maxGuests > 0 ? <p>Up to {maxGuests} guests</p> : null}
              <p>Check-in 2:00 PM · check-out 12:00 NN (Manila)</p>
              <p>Deposit via GCash / Maya QR · balance as agreed with the owner</p>
              {resort.contact_phone ? <p>{resort.contact_phone}</p> : null}
              {birSeal ? (
                <div className="border-t border-border/60 pt-5">
                  <p className="type-label">Registered business</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${birSeal.id}`}
                    alt="BIR badge of seal"
                    className="mt-3 max-h-28 w-auto object-contain"
                  />
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </section>

      {gallery.length > 0 ? (
        <section className="px-6 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="type-title">Inside the house</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {gallery.map((asset) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={asset.id}
                  src={`/api/media/${asset.id}`}
                  alt={asset.title || asset.section}
                  className="aspect-video w-full rounded-3xl object-cover"
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="type-title">Rates</h2>
          <p className="type-muted mt-2">
            Weekday vs weekend. Amounts shown as the bot will quote them.
          </p>
          {rates.length === 0 ? (
            <p className="type-muted mt-6">Rates will appear once the owner publishes them.</p>
          ) : (
            <div
              className={`mt-8 grid gap-4 ${rates.length === 1 ? "max-w-xl md:grid-cols-1" : "md:grid-cols-2"}`}
            >
              {rates.map((rate) => (
                <Card key={rate.id} className="rounded-3xl">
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
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="type-title">Guest reviews</h2>
          {reviews.length === 0 ? (
            <p className="type-muted mt-4 max-w-2xl">
              Reviews appear after checked-out stays. Guests leave feedback
              from their confirmation link once the booking is marked checked
              out.
            </p>
          ) : (
            <div className="mt-6 flex flex-col gap-4">
              {reviews.map((review) => (
                <Card key={review.id} className="rounded-3xl">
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
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="mt-auto px-6 pb-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-full border border-border/70 bg-card px-5 py-3">
          <div>
            <p className="font-heading text-lg">{resort.name}</p>
            <p className="type-muted">{resort.contact_phone}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="ghost">
              <Link href="/guest">Guest Booking</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link href="/">Umaykan</Link>
            </Button>
          </div>
        </div>
      </footer>
    </main>
  );
}
