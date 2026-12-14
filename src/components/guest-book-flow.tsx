"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { actionCreateGuestHold } from "@/app/guest-book-actions";
import { PhotoCarousel } from "@/components/photo-carousel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { addDaysIso, manilaTodayIso } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { unitTypeLabel } from "@/lib/rate-labels";
import { stayFactLines } from "@/lib/stay-details";
import type { MediaAsset, RateItem, Resort } from "@/lib/types";

type Step = "stay" | "details" | "terms" | "pay";

export function GuestBookFlow({
  resort,
  stays,
  addons,
  media,
  paymentQr,
  initialStayId,
}: {
  resort: Resort;
  stays: RateItem[];
  addons: RateItem[];
  media: MediaAsset[];
  paymentQr: MediaAsset | null;
  initialStayId?: string | null;
}) {
  const [step, setStep] = useState<Step>(stays.length > 1 ? "stay" : "details");
  const [pending, startTransition] = useTransition();
  const [accepted, setAccepted] = useState(false);
  const [signature, setSignature] = useState("");
  const [stayId, setStayId] = useState(
    initialStayId && stays.some((s) => s.id === initialStayId)
      ? initialStayId
      : (stays[0]?.id ?? ""),
  );
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const [form, setForm] = useState({
    guest_name: "",
    guest_phone: "",
    check_in: "",
    check_out: "",
    guests_count: "4",
  });
  const todayIso = useMemo(() => manilaTodayIso(), []);
  const checkOutMin = form.check_in
    ? addDaysIso(form.check_in, 1)
    : addDaysIso(todayIso, 1);

  const stay = stays.find((s) => s.id === stayId) ?? null;

  const dateError = useMemo(() => {
    if (!form.check_in && !form.check_out) return null;
    if (form.check_in && form.check_in < todayIso) {
      return "Check-in cannot be a past date.";
    }
    if (form.check_out && form.check_out < todayIso) {
      return "Check-out cannot be a past date.";
    }
    if (form.check_in && form.check_out && form.check_out <= form.check_in) {
      return "Check-out must be after check-in.";
    }
    return null;
  }, [form.check_in, form.check_out, todayIso]);

  useEffect(() => {
    if (stay) {
      setForm((f) => ({
        ...f,
        guests_count: String(
          Math.min(Number(f.guests_count) || 1, stay.capacity),
        ),
      }));
    }
  }, [stay]);

  const stayPhotos = useMemo(() => {
    if (!stay) return [] as MediaAsset[];
    const linked = media.filter((m) => m.rate_item_id === stay.id);
    if (linked.length) return linked;
    return media.filter(
      (m) =>
        !m.rate_item_id &&
        m.section !== "bir_seal" &&
        m.section !== "payment_qr",
    );
  }, [media, stay]);

  const carouselPhotos = useMemo(() => {
    const ordered = [
      ...stayPhotos.filter(
        (m) => m.section === "hero" || m.section === "room",
      ),
      ...stayPhotos.filter(
        (m) => m.section !== "hero" && m.section !== "room",
      ),
    ];
    const seen = new Set<string>();
    return ordered
      .filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      })
      .map((m) => ({ id: m.id, title: m.title }));
  }, [stayPhotos]);

  const quote = useMemo(() => {
    if (!stay || !form.check_in || !form.check_out) return null;
    const nights = nightsBetween(form.check_in, form.check_out);
    if (nights < 1) return null;
    const weekend = isWeekendStay(form.check_in, form.check_out);
    const night = weekend
      ? stay.weekend_rate_centavos
      : stay.weekday_rate_centavos;
    const stayTotal = night * nights;
    const addonLines = addons
      .map((a) => {
        const qty = Math.min(
          Math.max(0, addonQty[a.id] ?? 0),
          Math.max(1, a.capacity),
        );
        if (qty < 1) return null;
        return {
          id: a.id,
          name: a.name,
          quantity: qty,
          amount_centavos: a.weekday_rate_centavos * qty,
        };
      })
      .filter(Boolean) as {
      id: string;
      name: string;
      quantity: number;
      amount_centavos: number;
    }[];
    const addonsTotal = addonLines.reduce((s, l) => s + l.amount_centavos, 0);
    const total = stayTotal + addonsTotal;
    const deposit = Math.max(Math.round(total / 2), 1);
    return { nights, weekend, stayTotal, addonLines, addonsTotal, total, deposit };
  }, [stay, form.check_in, form.check_out, addons, addonQty]);

  const canAdvanceTerms =
    Boolean(resort.terms_and_conditions.trim()) &&
    accepted &&
    signature.trim().length >= 2;

  if (stays.length === 0) {
    return (
      <p className="type-muted rounded-2xl border border-dashed border-border/70 bg-card/80 p-6">
        Booking opens once the owner publishes a room or villa.
      </p>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="space-y-5">
        <div className="overflow-hidden rounded-[1.75rem] bg-umay-ink shadow-lg">
          {carouselPhotos.length > 0 ? (
            <PhotoCarousel
              photos={carouselPhotos}
              alt={stay?.name ?? resort.name}
              roundedClass="rounded-none"
              aspectClass="aspect-[4/3] sm:aspect-[16/10]"
            />
          ) : (
            <div className="flex aspect-[4/3] items-end bg-gradient-to-br from-umay-lagoon-deep to-umay-palm p-8 sm:aspect-[16/10]">
              <p className="font-heading text-3xl text-white">
                {stay?.name ?? resort.name}
              </p>
            </div>
          )}
          <div className="bg-umay-ink px-5 py-4 text-white selection:bg-white/25 selection:text-white">
            <p className="text-xs font-medium tracking-[0.18em] text-white/90 uppercase">
              {stay ? unitTypeLabel(stay.unit_type) : "Stay"}
            </p>
            <p className="mt-1 font-heading text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {stay?.name ?? "Choose a stay"}
            </p>
            {stay ? (
              <ul className="mt-3 space-y-1 text-sm leading-snug text-white/95">
                {stayFactLines(stay).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-border/60 bg-card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap gap-2 text-xs font-medium tracking-wide uppercase">
            {(
              [
                ["stay", "Stay"],
                ["details", "Details"],
                ["terms", "Terms"],
                ["pay", "Pay"],
              ] as const
            ).map(([key, label]) => (
              <span
                key={key}
                className={
                  step === key
                    ? "rounded-full bg-umay-lagoon-deep px-3 py-1 text-white"
                    : "rounded-full bg-muted px-3 py-1 text-muted-foreground"
                }
              >
                {label}
              </span>
            ))}
          </div>

          {step === "stay" ? (
            <div className="grid gap-3">
              <p className="font-heading text-xl">Choose your stay</p>
              <div className="grid gap-3">
                {stays.map((s) => {
                  const linked = media.filter((m) => m.rate_item_id === s.id);
                  const thumbs =
                    linked.length > 0
                      ? linked
                      : media.filter(
                          (m) =>
                            !m.rate_item_id &&
                            (m.section === "room" || m.section === "hero"),
                        ).slice(0, 1);
                  const selected = s.id === stayId;
                  return (
                    <div
                      key={s.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setStayId(s.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setStayId(s.id);
                        }
                      }}
                      className={`grid gap-3 rounded-2xl border p-3 text-left transition sm:grid-cols-[minmax(0,11rem)_1fr] ${
                        selected
                          ? "border-umay-lagoon bg-umay-mist ring-2 ring-umay-lagoon/40"
                          : "border-border/70 bg-background hover:border-umay-lagoon/50"
                      }`}
                    >
                      <PhotoCarousel
                        photos={thumbs.map((m) => ({
                          id: m.id,
                          title: m.title,
                        }))}
                        alt={s.name}
                        roundedClass="rounded-xl"
                        aspectClass="aspect-[5/4]"
                        className="w-full"
                      />
                      <div className="min-w-0 flex-1 self-center">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                          {unitTypeLabel(s.unit_type)}
                        </p>
                        <p className="font-heading text-lg text-foreground">
                          {s.name}
                        </p>
                        <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
                          {stayFactLines(s).map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                        <p className="mt-2 text-sm font-medium text-umay-lagoon-deep">
                          From {formatPhp(s.weekday_rate_centavos)} / night
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Button
                type="button"
                disabled={!stayId}
                onClick={() => setStep("details")}
              >
                Continue with this stay
              </Button>
            </div>
          ) : null}

          {step === "details" ? (
            <div className="grid gap-4">
              {stays.length > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => setStep("stay")}
                >
                  Change stay
                </Button>
              ) : null}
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
                    min={todayIso}
                    value={form.check_in}
                    onChange={(e) => {
                      const check_in = e.target.value;
                      setForm((f) => {
                        const next = { ...f, check_in };
                        if (
                          check_in &&
                          f.check_out &&
                          f.check_out <= check_in
                        ) {
                          next.check_out = addDaysIso(check_in, 1);
                        }
                        return next;
                      });
                    }}
                    required
                    aria-invalid={Boolean(
                      form.check_in && form.check_in < todayIso,
                    )}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="check_out">Check-out</Label>
                  <Input
                    id="check_out"
                    type="date"
                    min={checkOutMin}
                    value={form.check_out}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, check_out: e.target.value }))
                    }
                    required
                    aria-invalid={Boolean(
                      form.check_out &&
                        ((form.check_in && form.check_out <= form.check_in) ||
                          form.check_out < todayIso),
                    )}
                  />
                </div>
              </div>
              {dateError ? (
                <p className="text-sm text-destructive" role="alert">
                  {dateError}
                </p>
              ) : null}
              <div className="grid gap-2">
                <Label htmlFor="guests_count">Guests</Label>
                <Input
                  id="guests_count"
                  type="number"
                  min={1}
                  max={stay?.capacity ?? 1}
                  value={form.guests_count}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, guests_count: e.target.value }))
                  }
                />
              </div>

              {addons.length > 0 ? (
                <div className="grid gap-3 rounded-2xl bg-umay-mist/80 p-4">
                  <p className="font-heading text-lg">Extras</p>
                  {addons.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{a.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatPhp(a.weekday_rate_centavos)} each
                          {a.description ? ` · ${a.description}` : ""}
                        </p>
                      </div>
                      <Input
                        className="w-20"
                        type="number"
                        min={0}
                        max={a.capacity}
                        value={addonQty[a.id] ?? 0}
                        onChange={(e) =>
                          setAddonQty((q) => ({
                            ...q,
                            [a.id]: Number(e.target.value) || 0,
                          }))
                        }
                        aria-label={`Quantity for ${a.name}`}
                      />
                    </div>
                  ))}
                </div>
              ) : null}

              <Button
                type="button"
                disabled={
                  !form.guest_name || !quote || !stay || Boolean(dateError)
                }
                onClick={() => {
                  if (dateError) {
                    toast.error(dateError);
                    return;
                  }
                  setSignature((s) => s || form.guest_name);
                  setStep("terms");
                }}
              >
                Continue to terms
              </Button>
            </div>
          ) : null}

          {step === "terms" ? (
            <div className="grid gap-4">
              <div>
                <p className="font-heading text-xl">House terms</p>
                <p className="type-muted mt-1">
                  From {resort.name}. Read, accept, then sign before paying the
                  deposit.
                </p>
              </div>
              <div className="max-h-72 overflow-y-auto rounded-xl bg-muted/50 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {resort.terms_and_conditions || "Terms not published yet."}
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm leading-snug">
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0 rounded border-input accent-[color:var(--umay-lagoon)]"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  disabled={!resort.terms_and_conditions.trim()}
                />
                <span>
                  I have read and agree to the house terms of {resort.name}.
                </span>
              </label>
              <div className="grid gap-2">
                <Label htmlFor="terms_signature">Your full name</Label>
                <Input
                  id="terms_signature"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="Type your full legal name"
                  autoComplete="name"
                  required
                />
                <p className="type-muted text-xs">
                  Your typed name is your signature for this booking hold.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("details")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  disabled={!canAdvanceTerms}
                  onClick={() => setStep("pay")}
                >
                  Continue to payment
                </Button>
              </div>
            </div>
          ) : null}

          {step === "pay" ? (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!accepted || signature.trim().length < 2) {
                  toast.error("Accept and sign the terms first");
                  setStep("terms");
                  return;
                }
                if (!stay || !quote) {
                  toast.error("Pick a stay and dates first");
                  setStep("details");
                  return;
                }
                const data = new FormData(e.currentTarget);
                data.set("slug", resort.slug || "");
                data.set("guest_name", form.guest_name);
                data.set("guest_phone", form.guest_phone);
                data.set("check_in", form.check_in);
                data.set("check_out", form.check_out);
                data.set("guests_count", form.guests_count);
                data.set("rateItemId", stay.id);
                data.set("addonsJson", JSON.stringify(quote.addonLines));
                data.set("acceptTerms", "on");
                data.set("terms_signature", signature.trim());
                startTransition(async () => {
                  const result = await actionCreateGuestHold(data);
                  if (result && !result.ok) toast.error(result.error);
                });
              }}
            >
              <div>
                <p className="font-heading text-xl">Pay the deposit</p>
                <p className="type-muted mt-1">
                  Signed as {signature.trim()}. Send the deposit, then wait for
                  the owner to confirm before the stay is reserved.
                </p>
              </div>
              {quote ? (
                <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
                  Deposit to send: {formatPhp(quote.deposit)} of{" "}
                  {formatPhp(quote.total)} total
                </p>
              ) : null}
              <div className="rounded-xl border border-border/60 bg-umay-mist p-4">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  How to pay
                </p>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
                  {resort.payment_instructions ||
                    "The owner has not added payment steps yet."}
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
                    No QR uploaded yet. Follow the steps above or message the
                    house on Facebook.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("terms")}
                >
                  Back
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? <Spinner className="mr-2" /> : null}
                  Submit hold and open receipt
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </div>

      <aside className="lg:sticky lg:top-6">
        <div className="overflow-hidden rounded-[1.75rem] border border-border/50 bg-card/95 shadow-xl backdrop-blur-sm">
          <div className="border-b border-border/50 px-5 py-4">
            <p className="font-heading text-xl">Your stay</p>
            <p className="text-sm text-muted-foreground">{resort.name}</p>
          </div>
          <div className="space-y-3 px-5 py-4 text-sm">
            <SummaryRow
              label="Stay"
              value={stay?.name ?? "Not chosen yet"}
            />
            <SummaryRow
              label="Check-in"
              value={form.check_in || "Not set"}
            />
            <SummaryRow
              label="Check-out"
              value={form.check_out || "Not set"}
            />
            <SummaryRow
              label="Guests"
              value={`${form.guests_count || "0"} people`}
            />
            {quote?.addonLines.length ? (
              <div className="rounded-xl bg-muted/50 px-3 py-2">
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Extras
                </p>
                <ul className="mt-1 space-y-1">
                  {quote.addonLines.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2">
                      <span>
                        {l.name} ×{l.quantity}
                      </span>
                      <span>{formatPhp(l.amount_centavos)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <div className="border-t border-border/50 bg-umay-mist/60 px-5 py-4">
            {quote ? (
              <>
                <div className="flex justify-between text-sm">
                  <span>Stay</span>
                  <span>{formatPhp(quote.stayTotal)}</span>
                </div>
                {quote.addonsTotal > 0 ? (
                  <div className="mt-1 flex justify-between text-sm">
                    <span>Extras</span>
                    <span>{formatPhp(quote.addonsTotal)}</span>
                  </div>
                ) : null}
                <div className="mt-3 flex justify-between font-heading text-lg text-umay-lagoon-deep">
                  <span>Total</span>
                  <span>{formatPhp(quote.total)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Deposit due now: {formatPhp(quote.deposit)}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pick dates to see your total.
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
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
