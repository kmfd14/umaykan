export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { GuestBookingLookup } from "@/components/guest-booking-lookup";
import { Reveal } from "@/components/reveal";
import { DEMO_SLUG } from "@/lib/seed";

const showLocalSamples = !Boolean(
  process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim(),
);

export default async function GuestBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string }>;
}) {
  await connection();
  const { n } = await searchParams;

  return (
    <main className="flex flex-1 flex-col bg-[color:var(--umay-mist)]">
      <div className="border-b border-border/60 bg-card">
        <div className="mx-auto flex max-w-lg items-center justify-between px-6 py-4">
          <div>
            <p className="type-eyebrow text-primary">Guest booking</p>
            <h1 className="font-heading text-2xl text-accent-foreground">
              Find your stay
            </h1>
          </div>
          <Link
            href="/"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Umaykan
          </Link>
        </div>
      </div>

      <div className="mx-auto w-full max-w-lg px-6 py-10">
        <Reveal>
          <p className="type-muted mb-6">
            Don’t have the confirmation link from chat? Enter the 8-character
            booking number from your receipt plus the last name on the booking
            to open the same details page.
          </p>
        </Reveal>

        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
          <GuestBookingLookup hintBookingNumber={n} />
        </div>

        {showLocalSamples ? (
          <p className="type-muted mt-6 text-sm">
            Local demo: booking{" "}
            <span className="font-mono text-foreground">REYES7K2</span> · last
            name <span className="text-foreground">Reyes</span> · or open{" "}
            <Link
              href={`/${DEMO_SLUG}`}
              className="text-primary underline-offset-4 hover:underline"
            >
              Silong
            </Link>
            .
          </p>
        ) : null}
      </div>
    </main>
  );
}
