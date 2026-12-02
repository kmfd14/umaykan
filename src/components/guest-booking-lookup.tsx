"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { actionLookupGuestBooking } from "@/app/guest-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

export function GuestBookingLookup({
  hintBookingNumber,
}: {
  hintBookingNumber?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await actionLookupGuestBooking(data);
          if (result && !result.ok) toast.error(result.error);
        });
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="booking_number">Booking number</Label>
        <Input
          id="booking_number"
          name="booking_number"
          placeholder="8 characters · e.g. REYES7K2"
          defaultValue={hintBookingNumber}
          autoComplete="off"
          spellCheck={false}
          maxLength={12}
          className="font-mono uppercase tracking-widest"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="last_name">Last name</Label>
        <Input
          id="last_name"
          name="last_name"
          placeholder="As written on the booking"
          autoComplete="family-name"
          required
        />
      </div>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? <Spinner className="mr-2" /> : null}
        View booking
      </Button>
    </form>
  );
}
