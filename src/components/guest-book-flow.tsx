"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { XIcon } from "lucide-react";
import { toast } from "sonner";
import {
  actionCreateGuestHold,
  actionListAvailableStays,
} from "@/app/guest-book-actions";
import {
  PhotoCarousel,
  type CarouselPhoto,
} from "@/components/photo-carousel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { addDaysIso, manilaTodayIso } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { unitTypeLabel } from "@/lib/rate-labels";
import { planExtraPax } from "@/lib/stay-availability";
import { stayFactLines } from "@/lib/stay-details";
import type { MediaAsset, RateItem, Resort } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Dialog as DialogPrimitive } from "radix-ui";

type Step = "search" | "results" | "details" | "terms" | "pay";

type StayOffer = {
  id: string;
  name: string;
  description: string;
  capacity: number;
  area_sqm: number;
  units_count: number;
  extra_pax_max: number;
  extra_pax_fee_centavos: number;
  extra_bed_addon_id: string | null;
  unit_type: string;
  weekday_rate_centavos: number;
  weekend_rate_centavos: number;
  remaining: number;
};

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
  const [step, setStep] = useState<Step>("search");
  const [pending, startTransition] = useTransition();
  const [searchPending, setSearchPending] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [signature, setSignature] = useState("");
  const [offers, setOffers] = useState<StayOffer[]>([]);
  const [stayQty, setStayQty] = useState<Record<string, number>>({});
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<{
    name: string;
    photos: CarouselPhoto[];
  } | null>(null);
  const [form, setForm] = useState({
    guest_name: "",
    guest_phone: "",
    check_in: "",
    check_out: "",
    guests_count: "4",
  });
  const showStayHero = step === "details" || step === "terms" || step === "pay";
  const todayIso = useMemo(() => manilaTodayIso(), []);
  const checkOutMin = form.check_in
    ? addDaysIso(form.check_in, 1)
    : addDaysIso(todayIso, 1);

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

  const selectedOffers = useMemo(
    () =>
      offers
        .map((o) => ({ offer: o, qty: stayQty[o.id] ?? 0 }))
        .filter((row) => row.qty > 0),
    [offers, stayQty],
  );

  const primaryStayId =
    selectedOffers[0]?.offer.id ??
    (initialStayId && stays.some((s) => s.id === initialStayId)
      ? initialStayId
      : stays[0]?.id) ??
    "";

  const stay =
    stays.find((s) => s.id === primaryStayId) ??
    (selectedOffers[0]
      ? ({
          id: selectedOffers[0].offer.id,
          resort_id: resort.id,
          name: selectedOffers[0].offer.name,
          description: selectedOffers[0].offer.description,
          capacity: selectedOffers[0].offer.capacity,
          area_sqm: selectedOffers[0].offer.area_sqm,
          units_count: selectedOffers[0].offer.units_count,
          extra_pax_max: selectedOffers[0].offer.extra_pax_max,
          extra_pax_fee_centavos:
            selectedOffers[0].offer.extra_pax_fee_centavos,
          extra_bed_addon_id: selectedOffers[0].offer.extra_bed_addon_id,
          weekday_rate_centavos:
            selectedOffers[0].offer.weekday_rate_centavos,
          weekend_rate_centavos:
            selectedOffers[0].offer.weekend_rate_centavos,
          active: true,
          sort_order: 0,
          kind: "stay" as const,
          unit_type: (selectedOffers[0].offer.unit_type ||
            "villa") as RateItem["unit_type"],
        } satisfies RateItem)
      : null);

  const guestsNum = Math.max(1, Number(form.guests_count) || 1);
  const paxPlan = useMemo(
    () =>
      planExtraPax(
        selectedOffers.map(({ offer, qty }) => ({
          stay: offer,
          quantity: qty,
        })),
        guestsNum,
      ),
    [selectedOffers, guestsNum],
  );
  const cartError =
    selectedOffers.length === 0
      ? "Add at least one room or villa."
      : guestsNum > paxPlan.maxBeds
        ? `Selected stays sleep up to ${paxPlan.maxBeds}. Add more rooms or lower guests.`
        : paxPlan.extraGuests > 0 &&
            Object.keys(paxPlan.extraBedQtyByAddonId).length === 0
          ? "Extra guests need an extra-bed add-on on the villa. Ask the owner to set one, or add another room."
          : null;

  useEffect(() => {
    if (initialStayId && stays.some((s) => s.id === initialStayId)) {
      setStayQty((q) => ({ ...q, [initialStayId]: q[initialStayId] ?? 1 }));
    }
  }, [initialStayId, stays]);

  const stayPhotos = useMemo(() => {
    if (!stay) {
      return media.filter(
        (m) =>
          !m.rate_item_id &&
          m.section !== "bir_seal" &&
          m.section !== "payment_qr",
      );
    }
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
    if (!form.check_in || !form.check_out || selectedOffers.length === 0) {
      return null;
    }
    const nights = nightsBetween(form.check_in, form.check_out);
    if (nights < 1) return null;
    const weekend = isWeekendStay(form.check_in, form.check_out);
    let stayTotal = 0;
    const stayLines = selectedOffers.map(({ offer, qty }) => {
      const night = weekend
        ? offer.weekend_rate_centavos
        : offer.weekday_rate_centavos;
      const amount_centavos = night * nights * qty;
      stayTotal += amount_centavos;
      return {
        id: offer.id,
        name: offer.name,
        quantity: qty,
        amount_centavos,
      };
    });
    const qtyByAddon = new Map<string, number>();
    for (const a of addons) {
      const qty = Math.min(
        Math.max(0, addonQty[a.id] ?? 0),
        Math.max(1, a.capacity),
      );
      if (qty > 0) qtyByAddon.set(a.id, qty);
    }
    for (const [addonId, need] of Object.entries(paxPlan.extraBedQtyByAddonId)) {
      qtyByAddon.set(addonId, Math.max(qtyByAddon.get(addonId) ?? 0, need));
    }
    const addonLines: {
      id: string;
      name: string;
      quantity: number;
      amount_centavos: number;
    }[] = [];
    for (const [id, qty] of qtyByAddon) {
      const a = addons.find((x) => x.id === id);
      if (!a || qty < 1) continue;
      addonLines.push({
        id: a.id,
        name: a.name,
        quantity: qty,
        amount_centavos: a.weekday_rate_centavos * qty,
      });
    }
    for (const { offer } of selectedOffers) {
      const extra = paxPlan.extraByStayId[offer.id] ?? 0;
      if (extra < 1 || offer.extra_pax_fee_centavos < 1) continue;
      addonLines.push({
        id: `extra_pax:${offer.id}`,
        name: `Extra guest (${offer.name})`,
        quantity: extra,
        amount_centavos: offer.extra_pax_fee_centavos * extra * nights,
      });
    }
    const addonsTotal = addonLines.reduce((s, l) => s + l.amount_centavos, 0);
    const total = stayTotal + addonsTotal;
    const deposit = Math.max(Math.round(total / 2), 1);
    return {
      nights,
      weekend,
      stayTotal,
      stayLines,
      addonLines,
      addonsTotal,
      total,
      deposit,
      extraGuests: paxPlan.extraGuests,
    };
  }, [
    form.check_in,
    form.check_out,
    selectedOffers,
    addons,
    addonQty,
    paxPlan,
  ]);

  const canAdvanceTerms =
    Boolean(resort.terms_and_conditions.trim()) &&
    accepted &&
    signature.trim().length >= 2;

  async function runSearch() {
    if (dateError) {
      toast.error(dateError);
      return;
    }
    if (!form.check_in || !form.check_out) {
      toast.error("Choose check-in and check-out dates");
      return;
    }
    setSearchPending(true);
    try {
      const result = await actionListAvailableStays({
        slug: resort.slug || "",
        checkIn: form.check_in,
        checkOut: form.check_out,
        guests: guestsNum,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOffers(result.stays);
      setStayQty((prev) => {
        const next: Record<string, number> = {};
        for (const offer of result.stays) {
          const prior = prev[offer.id] ?? 0;
          next[offer.id] = Math.min(prior, offer.remaining);
        }
        if (
          initialStayId &&
          result.stays.some((s) => s.id === initialStayId) &&
          (next[initialStayId] ?? 0) < 1
        ) {
          next[initialStayId] = 1;
        }
        return next;
      });
      setStep("results");
    } finally {
      setSearchPending(false);
    }
  }

  if (stays.length === 0) {
    return (
      <p className="type-muted rounded-2xl border border-dashed border-border/70 bg-card/80 p-6">
        Booking opens once the owner publishes a room or villa.
      </p>
    );
  }

  const staySummary =
    selectedOffers.length === 0
      ? "Not chosen yet"
      : selectedOffers
          .map(({ offer, qty }) =>
            qty > 1 ? `${offer.name} ×${qty}` : offer.name,
          )
          .join(", ");

  function photosForStay(stayId: string): CarouselPhoto[] {
    const linked = media.filter((m) => m.rate_item_id === stayId);
    const source =
      linked.length > 0
        ? linked
        : media.filter(
            (m) =>
              !m.rate_item_id &&
              (m.section === "room" || m.section === "hero"),
          );
    return source.map((m) => ({ id: m.id, title: m.title }));
  }

  return (
    <>
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="space-y-5">
        {showStayHero ? (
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
              <p className="text-xs font-medium tracking-wide text-white/70 uppercase">
                {stay ? unitTypeLabel(stay.unit_type) : "Stay"}
              </p>
              <p className="font-heading text-2xl">
                {stay?.name ?? resort.name}
              </p>
              {stay ? (
                <ul className="mt-2 space-y-0.5 text-sm text-white/80">
                  {stayFactLines(stay).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="rounded-[1.75rem] border border-border/60 bg-card/95 p-5 shadow-sm sm:p-6">
          {step === "search" ? (
            <div className="grid gap-4">
              <div>
                <p className="font-heading text-xl">Find a stay</p>
                <p className="type-muted mt-1">
                  Choose dates and guests, then see rooms and villas that are
                  free.
                </p>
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
                  value={form.guests_count}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, guests_count: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  searchPending ||
                  !form.check_in ||
                  !form.check_out ||
                  Boolean(dateError)
                }
                onClick={() => void runSearch()}
              >
                {searchPending ? <Spinner className="mr-2" /> : null}
                Show available stays
              </Button>
            </div>
          ) : null}

          {step === "results" ? (
            <div className="grid gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-heading text-xl">Available stays</p>
                  <p className="type-muted mt-1">
                    {form.check_in} → {form.check_out} · {guestsNum} guests
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("search")}
                >
                  Change dates
                </Button>
              </div>
              {offers.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border/70 bg-umay-mist/50 p-6 text-sm text-muted-foreground">
                  No rooms for these dates. Try other dates or fewer guests.
                </p>
              ) : (
                <div className="grid gap-3">
                  {offers.map((o) => {
                    const qty = stayQty[o.id] ?? 0;
                    const catalog = stays.find((s) => s.id === o.id);
                    const photos = photosForStay(o.id);
                    return (
                      <div
                        key={o.id}
                        className={`grid gap-3 rounded-2xl border p-3 sm:grid-cols-[minmax(0,11rem)_1fr] ${
                          qty > 0
                            ? "border-umay-lagoon bg-umay-mist ring-2 ring-umay-lagoon/40"
                            : "border-border/70 bg-background"
                        }`}
                      >
                        {photos.length > 0 ? (
                          <button
                            type="button"
                            className="group relative overflow-hidden rounded-xl text-left focus-visible:ring-2 focus-visible:ring-umay-lagoon focus-visible:outline-none"
                            onClick={() =>
                              setPreview({ name: o.name, photos })
                            }
                            aria-label={`View photos of ${o.name}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/media/${photos[0]!.id}`}
                              alt={photos[0]!.title || o.name}
                              className="aspect-[5/4] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                            />
                            <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/15" />
                            {photos.length > 1 ? (
                              <span className="absolute right-2 bottom-2 rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
                                1 / {photos.length}
                              </span>
                            ) : null}
                          </button>
                        ) : (
                          <div className="flex aspect-[5/4] items-end rounded-xl bg-gradient-to-br from-umay-lagoon-deep to-umay-palm p-3">
                            <p className="font-heading text-lg text-white">
                              {o.name}
                            </p>
                          </div>
                        )}
                        <div className="min-w-0 flex-1 self-center">
                          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {unitTypeLabel(
                              (o.unit_type ||
                                "villa") as RateItem["unit_type"],
                            )}
                          </p>
                          <p className="font-heading text-lg text-foreground">
                            {o.name}
                          </p>
                          <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
                            {stayFactLines(
                              catalog ?? {
                                capacity: o.capacity,
                                area_sqm: o.area_sqm,
                                description: o.description,
                                extra_pax_max: o.extra_pax_max,
                              },
                            ).map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                          <p className="mt-2 text-sm font-medium text-umay-lagoon-deep">
                            From {formatPhp(o.weekday_rate_centavos)} / night
                            {o.remaining > 1
                              ? ` · ${o.remaining} left`
                              : " · 1 left"}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={qty < 1}
                              onClick={() =>
                                setStayQty((q) => ({
                                  ...q,
                                  [o.id]: Math.max(0, (q[o.id] ?? 0) - 1),
                                }))
                              }
                            >
                              Remove
                            </Button>
                            <span className="min-w-8 text-center text-sm font-medium tabular-nums">
                              {qty}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              disabled={qty >= o.remaining}
                              onClick={() =>
                                setStayQty((q) => ({
                                  ...q,
                                  [o.id]: Math.min(
                                    o.remaining,
                                    (q[o.id] ?? 0) + 1,
                                  ),
                                }))
                              }
                            >
                              Add
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {cartError && selectedOffers.length > 0 ? (
                <p className="text-sm text-destructive" role="alert">
                  {cartError}
                </p>
              ) : null}
              {!cartError &&
              selectedOffers.length > 0 &&
              paxPlan.extraGuests > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {paxPlan.extraGuests} extra guest
                  {paxPlan.extraGuests === 1 ? "" : "s"} need the extra-bed
                  add-on (included in the quote).
                </p>
              ) : null}
              {!cartError &&
              selectedOffers.length > 0 &&
              paxPlan.extraGuests === 0 &&
              paxPlan.baseBeds >= guestsNum ? (
                <p className="text-sm text-muted-foreground">
                  Selected stays cover {guestsNum} guests (
                  {paxPlan.baseBeds} beds).
                </p>
              ) : null}
              <Button
                type="button"
                disabled={Boolean(cartError) || selectedOffers.length === 0}
                onClick={() => {
                  if (cartError) {
                    toast.error(cartError);
                    return;
                  }
                  setStep("details");
                }}
              >
                Continue with selected stays
              </Button>
            </div>
          ) : null}

          {step === "details" ? (
            <div className="grid gap-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => setStep("results")}
              >
                Change stays
              </Button>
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
                disabled={!form.guest_name || !quote || Boolean(cartError)}
                onClick={() => {
                  if (cartError) {
                    toast.error(cartError);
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
                if (!quote || selectedOffers.length === 0) {
                  toast.error("Pick stays and dates first");
                  setStep("search");
                  return;
                }
                const data = new FormData(e.currentTarget);
                data.set("slug", resort.slug || "");
                data.set("guest_name", form.guest_name);
                data.set("guest_phone", form.guest_phone);
                data.set("check_in", form.check_in);
                data.set("check_out", form.check_out);
                data.set("guests_count", form.guests_count);
                data.set("rateItemId", selectedOffers[0]!.offer.id);
                data.set("staysJson", JSON.stringify(quote.stayLines));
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
            <SummaryRow label="Stay" value={staySummary} />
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
                Pick dates and stays to see your total.
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>

    <Dialog
      open={Boolean(preview)}
      onOpenChange={(open) => {
        if (!open) setPreview(null);
      }}
    >
      <DialogPortal>
        <DialogOverlay className="bg-black/70 supports-backdrop-filter:backdrop-blur-sm" />
        <DialogPrimitive.Content
          data-slot="dialog-content"
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[min(96vw,56rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-umay-ink p-3 text-white shadow-lg outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          )}
        >
          <DialogTitle className="sr-only">
            {preview?.name ?? "Stay photos"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Browse photos of {preview?.name ?? "this stay"}
          </DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-3 right-3 z-10 text-white hover:bg-white/15 hover:text-white"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </Button>
          </DialogClose>
          {preview ? (
            <PhotoCarousel
              photos={preview.photos}
              alt={preview.name}
              roundedClass="rounded-xl"
              aspectClass="aspect-[16/10]"
            />
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
    </>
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
