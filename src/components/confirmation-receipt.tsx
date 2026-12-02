import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { statusLabel, type BookingStatus } from "@/lib/booking-status";
import { formatStayRange, nightsBetween } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import type { BookingWithMoney, Resort } from "@/lib/types";

export function ConfirmationReceipt({
  booking,
  resort,
  awaitingDeposit = false,
  paymentQrId = null,
}: {
  booking: BookingWithMoney;
  resort: Resort;
  awaitingDeposit?: boolean;
  paymentQrId?: string | null;
}) {
  const paidConfirmed = booking.amount_paid_centavos > 0;
  const fullyPaid = booking.balance_due_centavos === 0;
  const nights = nightsBetween(booking.check_in, booking.check_out);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <p className="type-eyebrow text-primary">
        {awaitingDeposit ? "Deposit pending" : "Booking confirmation"}
      </p>

      <Card className="mt-4 ring-foreground/8">
        <CardHeader className="border-b [.border-b]:pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <CardTitle className="font-heading text-2xl leading-tight tracking-tight text-accent-foreground sm:text-3xl">
                {resort.name}
              </CardTitle>
              <CardDescription className="text-base">
                {resort.location_label}
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="secondary">
                {statusLabel(booking.status as BookingStatus)}
              </Badge>
              {paidConfirmed ? (
                <span className="stamp-settle inline-flex border-2 border-chart-4 px-2.5 py-1 font-heading text-xs font-medium tracking-wide text-chart-4 uppercase">
                  {fullyPaid ? "Paid · Confirmed" : "Deposit received"}
                </span>
              ) : (
                <Badge variant="destructive">Awaiting owner confirm</Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 pt-2">
          {awaitingDeposit ? (
            <section className="rounded-lg border border-dashed border-border bg-muted/40 px-4 py-4 text-sm leading-relaxed">
              <p className="font-medium">Next step</p>
              <p className="mt-2 text-muted-foreground">
                Send the deposit using the instructions below. Your dates are on
                hold as an inquiry until the owner confirms payment — then this
                page becomes your reserved confirmation.
              </p>
              {resort.payment_instructions ? (
                <p className="mt-3 whitespace-pre-wrap">
                  {resort.payment_instructions}
                </p>
              ) : null}
              {paymentQrId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/media/${paymentQrId}`}
                  alt="Payment QR"
                  className="mx-auto mt-4 max-h-48 w-auto rounded-lg bg-white p-3 object-contain"
                />
              ) : null}
              <p className="mt-3 type-muted">
                Deposit due: {formatPhp(booking.deposit_amount_centavos)}
              </p>
            </section>
          ) : null}

          <section className="flex flex-col gap-1">
            <p className="type-label">Guest</p>
            <p className="font-heading text-xl leading-snug tracking-tight">
              {booking.guest_name}
            </p>
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <section className="flex flex-col gap-1">
              <p className="type-label">Stay</p>
              <p className="type-body-strong">
                {formatStayRange(booking.check_in, booking.check_out)}
              </p>
              <p className="type-muted">
                {nights} {nights === 1 ? "night" : "nights"}
              </p>
            </section>
            <section className="flex flex-col gap-1">
              <p className="type-label">Party</p>
              <p className="type-body-strong">
                {booking.guests_count}{" "}
                {booking.guests_count === 1 ? "guest" : "guests"}
              </p>
              <p className="type-muted">{booking.unit_label}</p>
            </section>
          </div>

          <Separator />

          <section className="flex flex-col gap-3 rounded-lg bg-muted/60 px-4 py-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="type-muted">Total</span>
              <span className="type-body-strong tabular-nums">
                {formatPhp(booking.total_amount_centavos)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="type-muted">Paid</span>
              <span className="type-body-strong tabular-nums text-primary">
                {formatPhp(booking.amount_paid_centavos)}
              </span>
            </div>
            <Separator />
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-heading text-base tracking-tight">
                Balance due
              </span>
              <span className="font-heading text-lg tracking-tight tabular-nums">
                {formatPhp(booking.balance_due_centavos)}
              </span>
            </div>
          </section>

          {booking.terms_signature ? (
            <section className="rounded-lg border border-border/60 bg-muted/40 px-4 py-3">
              <p className="type-label">Digital signature</p>
              <p className="mt-1 font-heading text-lg tracking-tight">
                {booking.terms_signature}
              </p>
              {booking.terms_accepted_at ? (
                <p className="type-muted mt-1 text-xs">
                  Signed{" "}
                  {new Date(booking.terms_accepted_at).toLocaleString("en-PH", {
                    timeZone: "Asia/Manila",
                  })}{" "}
                  (Asia/Manila)
                </p>
              ) : null}
              {(booking.terms_text_snapshot || resort.terms_and_conditions) &&
              awaitingDeposit ? (
                <p className="mt-3 max-h-36 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                  {booking.terms_text_snapshot || resort.terms_and_conditions}
                </p>
              ) : null}
            </section>
          ) : awaitingDeposit && resort.terms_and_conditions ? (
            <section className="flex flex-col gap-1">
              <p className="type-label">Accepted terms</p>
              <p className="max-h-40 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {resort.terms_and_conditions}
              </p>
            </section>
          ) : null}

          {booking.notes ? (
            <section className="flex flex-col gap-1">
              <p className="type-label">Notes</p>
              <p className="type-body leading-relaxed">{booking.notes}</p>
            </section>
          ) : null}

          <section className="rounded-lg bg-muted/50 px-4 py-3">
            <p className="type-label">Booking number</p>
            <p className="mt-1 font-mono text-lg tracking-wide text-accent-foreground">
              {booking.booking_number}
            </p>
            <p className="type-muted mt-1 text-xs">
              8-character reference — keep it with your last name to reopen the
              booking at Guest Booking if you lose the link.
            </p>
          </section>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-3 border-t [.border-t]:pt-4">
          <p className="type-body text-muted-foreground">
            Questions? Message us on{" "}
            <a
              className="font-medium text-primary underline-offset-4 hover:underline"
              href={resort.facebook_url}
              target="_blank"
              rel="noreferrer"
            >
              Facebook
            </a>{" "}
            or call{" "}
            <a
              className="font-medium text-primary underline-offset-4 hover:underline"
              href={`tel:${resort.contact_phone}`}
            >
              {resort.contact_phone}
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href={resort.slug ? `/${resort.slug}` : "/"}>
                Back to {resort.name}
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/guest">Guest Booking lookup</Link>
            </Button>
          </div>
        </CardFooter>
      </Card>
    </main>
  );
}
