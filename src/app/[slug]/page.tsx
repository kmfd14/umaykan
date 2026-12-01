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
import { Separator } from "@/components/ui/separator";
import { listMediaAssets } from "@/lib/media";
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

  const [rates, reviews, media] = await Promise.all([
    listActiveRateItems(resort.id),
    listPublishedReviews(resort.id),
    listMediaAssets(resort.id),
  ]);
  const gallery = media.filter((m) => m.section !== "hero");
  const heroMedia = media.find((m) => m.section === "hero");
  const heroUrl = heroMedia
    ? `/api/media/${heroMedia.id}`
    : resort.hero_image_url;

  return (
    <main className="flex flex-1 flex-col">
      <section className="relative min-h-[70svh] overflow-hidden">
        <div
          className="hero-atmosphere absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(6,78,76,0.58), rgba(26,43,36,0.38)), url(${heroUrl})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
          aria-hidden
        />
        <div className="relative z-10 mx-auto flex min-h-[70svh] max-w-5xl flex-col justify-end px-6 pb-14 pt-20 text-white">
          <p className="mb-3 text-[0.7rem] font-medium tracking-[0.28em] text-secondary uppercase">
            {resort.location_label}
          </p>
          <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] tracking-tight md:text-6xl">
            {resort.name}
          </h1>
          <p className="mt-4 max-w-xl font-heading text-2xl leading-snug text-secondary">
            {resort.tagline}
          </p>
          <div className="mt-8">
            <Button asChild size="lg" variant="secondary">
              <a href={resort.facebook_url} target="_blank" rel="noreferrer">
                Message on Facebook
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-6 py-14">
        <h2 className="type-title">The stay</h2>
        <p className="type-body text-muted-foreground text-lg">
          {resort.description}
        </p>
      </section>

      {gallery.length > 0 ? (
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-14">
          <h2 className="type-title">Inside the house</h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {gallery.map((asset) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={asset.id}
                src={`/api/media/${asset.id}`}
                alt={asset.title || asset.section}
                className="aspect-video w-full rounded-xl object-cover"
              />
            ))}
          </div>
        </section>
      ) : null}

      <Separator />

      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-14">
        <h2 className="type-title">Rates</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {rates.map((rate) => (
            <Card key={rate.id}>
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
      </section>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-14">
        <h2 className="type-title">Guest reviews</h2>
        {reviews.length === 0 ? (
          <p className="type-muted">Reviews appear after checked-out stays.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {reviews.map((review) => (
              <Card key={review.id}>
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
      </section>

      <footer className="mt-auto border-t px-6 py-6">
        <div className="mx-auto flex max-w-5xl justify-between gap-3">
          <p className="type-muted">{resort.contact_phone}</p>
          <Link
            href="/"
            className="type-muted underline-offset-4 hover:underline"
          >
            BahayLink
          </Link>
        </div>
      </footer>
    </main>
  );
}
