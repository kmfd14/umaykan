"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { actionCreateGuestHold } from "@/app/guest-book-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { formatPhp } from "@/lib/money";
import type { MediaAsset, RateItem, Resort } from "@/lib/types";

type Step = "details" | "terms" | "pay";

export function GuestBookFlow({
  resort,
  rate,
  paymentQr,
}: {
  resort: Resort;
  rate: RateItem | null;
  paymentQr: MediaAsset | null;
}) {
  const [step, setStep] = useState<Step>("details");
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    guest_name: "",
    guest_phone: "",
    check_in: "",
    check_out: "",
    guests_count: "6",
  });

  const quote = useMemo(() => {
    if (!rate || !form.check_in || !form.check_out) return null;
    const nights = nightsBetween(form.check_in, form.check_out);
    if (nights < 1) return null;
    const weekend = isWeekendStay(form.check_in, form.check_out);
    const night = weekend
      ? rate.weekend_rate_centavos
      : rate.weekday_rate_centavos;
    const total = night * nights;
    const deposit = Math.max(Math.round(total / 2), 1);
    return { nights, weekend, total, deposit };
  }, [rate, form.check_in, form.check_out]);

  if (!rate) {
    return (
      <p className="type-muted">
        Booking is unavailable until the owner publishes a rate.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
      <div className="mb-5 flex gap-2 text-xs font-medium tracking-wide uppercase">
        {(
          [
            ["details", "1 · Details"],
            ["terms", "2 · Terms"],
            ["pay", "3 · Pay"],
          ] as const
        ).map(([key, label]) => (
          <span
            key={key}
            className={
              step === key
                ? "rounded-full bg-primary px-3 py-1 text-primary-foreground"
                : "rounded-full bg-muted px-3 py-1 text-muted-foreground"
            }
          >
            {label}
          </span>
        ))}
      </div>

      {step === "details" ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="guest_name">Guest name</Label>
            <Input
              id="guest_name"
              value={form.guest_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, guest_name: e.target.value }))
              }
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="guest_phone">Mobile</Label>
            <Input
              id="guest_phone"
              value={form.guest_phone}
              onChange={(e) =>
                setForm((f) => ({ ...f, guest_phone: e.target.value }))
              }
              placeholder="+63917…"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="check_in">Check-in</Label>
              <Input
                id="check_in"
                type="date"
                value={form.check_in}
                onChange={(e) =>
                  setForm((f) => ({ ...f, check_in: e.target.value }))
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="check_out">Check-out</Label>
              <Input
                id="check_out"
                type="date"
                value={form.check_out}
                onChange={(e) =>
                  setForm((f) => ({ ...f, check_out: e.target.value }))
                }
                required
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="guests_count">Guests</Label>
            <Input
              id="guests_count"
              type="number"
              min={1}
              max={rate.capacity}
              value={form.guests_count}
              onChange={(e) =>
                setForm((f) => ({ ...f, guests_count: e.target.value }))
              }
            />
          </div>
          {quote ? (
            <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
              {quote.nights} night{quote.nights === 1 ? "" : "s"} ·{" "}
              {quote.weekend ? "weekend" : "weekday"} rate · Total{" "}
              <strong>{formatPhp(quote.total)}</strong> · Deposit due{" "}
              <strong>{formatPhp(quote.deposit)}</strong>
            </p>
          ) : null}
          <Button
            type="button"
            disabled={!form.guest_name || !quote}
            onClick={() => setStep("terms")}
          >
            Continue to terms
          </Button>
        </div>
      ) : null}

      {step === "terms" ? (
        <div className="grid gap-4">
          <div>
            <p className="font-heading text-xl">Terms & conditions</p>
            <p className="type-muted mt-1">
              From {resort.name} — read before paying the deposit.
            </p>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl bg-muted/50 p-4 text-sm leading-relaxed whitespace-pre-wrap">
            {resort.terms_and_conditions || "Terms not published yet."}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setStep("details")}>
              Back
            </Button>
            <Button
              type="button"
              disabled={!resort.terms_and_conditions.trim()}
              onClick={() => setStep("pay")}
            >
              I accept — show payment
            </Button>
          </div>
        </div>
      ) : null}

      {step === "pay" ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            data.set("slug", resort.slug || "");
            data.set("guest_name", form.guest_name);
            data.set("guest_phone", form.guest_phone);
            data.set("check_in", form.check_in);
            data.set("check_out", form.check_out);
            data.set("guests_count", form.guests_count);
            data.set("acceptTerms", "on");
            startTransition(async () => {
              const result = await actionCreateGuestHold(data);
              if (result && !result.ok) toast.error(result.error);
            });
          }}
        >
          <div>
            <p className="font-heading text-xl">Pay the deposit</p>
            <p className="type-muted mt-1">
              Send the initial payment, then wait for the owner to confirm.
              Your hold stays in Inquiry until then.
            </p>
          </div>
          {quote ? (
            <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
              Deposit to send: <strong>{formatPhp(quote.deposit)}</strong> of{" "}
              {formatPhp(quote.total)} total
            </p>
          ) : null}
          <div className="rounded-xl border border-border/60 bg-[color:var(--bahay-mist)] p-4">
            <p className="type-label">Payment instructions</p>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
              {resort.payment_instructions ||
                "Owner has not added payment instructions yet."}
            </p>
            {paymentQr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/media/${paymentQr.id}`}
                alt="Payment QR"
                className="mx-auto mt-4 max-h-56 w-auto rounded-lg bg-white p-3 object-contain"
              />
            ) : (
              <p className="type-muted mt-3">
                No QR uploaded yet — follow the instructions above or message
                the house on Facebook.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setStep("terms")}>
              Back
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner className="mr-2" /> : null}
              Submit hold & open receipt
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`);
  const b = Date.parse(`${checkOut}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

function isWeekendStay(checkIn: string, checkOut: string): boolean {
  const start = Date.parse(`${checkIn}T00:00:00+08:00`);
  const end = Date.parse(`${checkOut}T00:00:00+08:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  for (let t = start; t < end; t += 86_400_000) {
    const wd = new Date(t).getUTCDay();
    if (wd === 5 || wd === 6) return true;
  }
  return false;
}
