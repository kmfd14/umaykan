"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  actionDeleteMedia,
  actionSavePaymentProfile,
  actionUploadPaymentQr,
} from "@/app/owner-console-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import {
  DEFAULT_PAYMENT_INSTRUCTIONS,
  DEFAULT_RESORT_TERMS,
} from "@/lib/default-terms";
import type { MediaAsset } from "@/lib/types";

export function OwnerPaymentPanel({
  resort,
  paymentQr,
}: {
  resort: {
    terms_and_conditions: string;
    payment_instructions: string;
  };
  paymentQr: MediaAsset | null;
}) {
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [terms, setTerms] = useState(resort.terms_and_conditions);
  const [instructions, setInstructions] = useState(
    resort.payment_instructions,
  );

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form
        className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(async () => {
            const result = await actionSavePaymentProfile(data);
            if (!result.ok) toast.error(result.error);
            else toast.success("Terms & payment copy saved");
          });
        }}
      >
        <div>
          <p className="font-heading text-xl">Terms & payment copy</p>
          <p className="type-muted mt-1">
            Guests must check accept and digitally sign this text before
            deposit. Edit freely for your house.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="terms">Terms & conditions</Label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setTerms(DEFAULT_RESORT_TERMS);
                setInstructions((i) => i.trim() || DEFAULT_PAYMENT_INSTRUCTIONS);
                toast.message("Loaded default rental terms. Save to keep");
              }}
            >
              Load default terms
            </Button>
          </div>
          <Textarea
            id="terms"
            name="terms"
            rows={14}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="instructions">Payment instructions</Label>
          <Textarea
            id="instructions"
            name="instructions"
            rows={5}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="GCash name, account number, what to put in the notes…"
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner className="mr-2" /> : null}
          Save copy
        </Button>
      </form>

      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5">
        <div>
          <p className="font-heading text-xl">Payment QR</p>
          <p className="type-muted mt-1">
            Guests see this after accepting terms.
          </p>
        </div>
        {paymentQr ? (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${paymentQr.id}`}
              alt="Payment QR"
              className="max-h-48 w-auto rounded-lg bg-white p-3 object-contain ring-1 ring-border"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={() => {
                startTransition(async () => {
                  const result = await actionDeleteMedia(paymentQr.id);
                  if (!result.ok) toast.error(result.error);
                  else toast.success("QR removed");
                });
              }}
            >
              Remove QR
            </Button>
          </div>
        ) : (
          <p className="type-muted">No QR uploaded yet.</p>
        )}
        <form
          className="flex flex-col gap-3 border-t border-border/60 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const form = e.currentTarget;
            startTransition(async () => {
              const result = await actionUploadPaymentQr(data);
              if (!result.ok) toast.error(result.error);
              else {
                toast.success("Payment QR uploaded");
                form.reset();
                if (fileRef.current) fileRef.current.value = "";
              }
            });
          }}
        >
          <Label htmlFor="qr">Upload QR image</Label>
          <Input
            ref={fileRef}
            id="qr"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner className="mr-2" /> : null}
            Upload QR
          </Button>
        </form>
      </div>
    </div>
  );
}
