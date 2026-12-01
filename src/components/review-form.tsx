"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { actionSubmitReview } from "@/app/review-actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

export function ReviewForm({ token }: { token: string }) {
  const [rating, setRating] = useState("5");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        data.set("token", token);
        data.set("rating", rating);
        startTransition(async () => {
          const result = await actionSubmitReview(data);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Thanks — your review is live.");
          form.reset();
        });
      }}
    >
      <div>
        <p className="font-heading text-xl tracking-tight">How was your stay?</p>
        <p className="type-muted mt-1">
          Only guests with a checked-out booking can leave a review.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rating">Rating</Label>
        <Select value={rating} onValueChange={(v) => v && setRating(v)}>
          <SelectTrigger id="rating" className="w-full">
            <SelectValue placeholder="Choose rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {[5, 4, 3, 2, 1].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} / 5
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Your review</Label>
        <Textarea
          id="body"
          name="body"
          required
          maxLength={2000}
          rows={4}
          placeholder="Pool, quiet nights, grill space…"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? <Spinner className="mr-2" /> : null}
        Publish review
      </Button>
    </form>
  );
}
