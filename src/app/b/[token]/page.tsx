export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBookingByToken } from "@/lib/bookings";
import { statusLabel } from "@/lib/booking-status";
import { formatStayRange, nightsBetween } from "@/lib/dates";
import { formatPhp } from "@/lib/money";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const result = await getBookingByToken(token);
  if (!result) notFound();

  const { booking, resort } = result;
  const paidConfirmed = booking.amount_paid_centavos > 0;
  const fullyPaid = booking.balance_due_centavos === 0;

  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-1 flex-col px-6 py-12">
      <p className="text-xs uppercase tracking-[0.22em] text-[color:var(--bahay-palm)]">
        Booking confirmation
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[color:var(--bahay-lagoon-deep)] md:text-5xl">
        {resort.name}
      </h1>
      <p className="mt-2 text-[color:var(--bahay-ink)]/65">{resort.location_label}</p>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <p className="text-lg text-[color:var(--bahay-ink)]">
          {statusLabel(booking.status)}
        </p>
        {paidConfirmed ? (
          <span className="stamp-settle inline-flex rounded border-2 border-[color:var(--bahay-bamboo)] px-3 py-1 font-[family-name:var(--font-display)] text-sm uppercase tracking-wide text-[color:var(--bahay-bamboo)]">
            {fullyPaid ? "Paid · Confirmed" : "Deposit received"}
          </span>
        ) : (
          <span className="text-sm text-[color:var(--bahay-danger)]">
            Awaiting initial payment
          </span>
        )}
      </div>

      <div className="mt-10 space-y-6 border-t border-[color:var(--bahay-sand-warm)]/50 pt-8">
        <div>
          <p className="text-xs uppercase tracking-wide text-[color:var(--bahay-ink)]/45">
            Guest
          </p>
          <p className="mt-1 text-2xl font-[family-name:var(--font-display)]">
            {booking.guest_name}
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-[color:var(--bahay-ink)]/45">
              Stay
            </p>
            <p className="mt-1 text-lg">
              {formatStayRange(booking.check_in, booking.check_out)}
            </p>
            <p className="text-sm text-[color:var(--bahay-ink)]/60">
              {nightsBetween(booking.check_in, booking.check_out)} nights
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-[color:var(--bahay-ink)]/45">
              Party
            </p>
            <p className="mt-1 text-lg">{booking.guests_count} guests</p>
            <p className="text-sm text-[color:var(--bahay-ink)]/60">
              {booking.unit_label}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[color:var(--bahay-foam)] p-5">
          <div className="flex justify-between text-sm">
            <span>Total</span>
            <span>{formatPhp(booking.total_amount_centavos)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm text-[color:var(--bahay-success)]">
            <span>Paid</span>
            <span>{formatPhp(booking.amount_paid_centavos)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-[color:var(--bahay-sand)]/60 pt-2 text-base font-semibold">
            <span>Balance due</span>
            <span>{formatPhp(booking.balance_due_centavos)}</span>
          </div>
        </div>

        {booking.notes ? (
          <p className="text-sm leading-relaxed text-[color:var(--bahay-ink)]/75">
            {booking.notes}
          </p>
        ) : null}

        <p className="text-xs text-[color:var(--bahay-ink)]/45">
          Reference · {booking.public_token}
        </p>
        <p className="text-sm text-[color:var(--bahay-ink)]/70">
          Questions? Message us on{" "}
          <a
            className="text-[color:var(--bahay-lagoon)] underline-offset-2 hover:underline"
            href={resort.facebook_url}
            target="_blank"
            rel="noreferrer"
          >
            Facebook
          </a>{" "}
          or call {resort.contact_phone}.
        </p>
      </div>

      <Link
        href="/"
        className="mt-12 text-sm text-[color:var(--bahay-lagoon)] underline-offset-4 hover:underline"
      >
        Back to {resort.name}
      </Link>
    </main>
  );
}
