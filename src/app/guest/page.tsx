export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { GuestBookingLookup } from "@/components/guest-booking-lookup";
import { PublicNav } from "@/components/public-nav";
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
    <main className="flex flex-1 flex-col bg-background">
      <PublicNav
        links={[
          { href: "/", label: "Home" },
          { href: "/login", label: "Login" },
        ]}
      />

      <div className="mx-auto w-full max-w-lg px-6 py-10">
        <p className="type-eyebrow text-primary">Guest booking</p>
        <h1 className="mt-2 font-heading text-3xl text-accent-foreground">
          Find your stay
        </h1>
        <p className="type-muted mt-3 mb-6">
          Don’t have the confirmation link from chat? Enter the booking number
          from your receipt plus the last name on the booking to open the same
          details page.
        </p>

        <div className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6">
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
