"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import {
  actionDeleteMedia,
  actionUploadBirSeal,
} from "@/app/owner-console-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import type { MediaAsset } from "@/lib/types";

export function BirSealPanel({ seal }: { seal: MediaAsset | null }) {
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form
        className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          startTransition(async () => {
            const result = await actionUploadBirSeal(data);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("BIR seal updated");
            form.reset();
            if (fileRef.current) fileRef.current.value = "";
          });
        }}
      >
        <div>
          <p className="font-heading text-xl">Upload BIR badge of seal</p>
          <p className="type-muted mt-1">
            JPEG, PNG, or WebP · max 2 MB. Replaces the previous seal. Shown on
            your public landing under “Registered business”.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Label</Label>
          <Input
            id="title"
            name="title"
            defaultValue="BIR registered"
            placeholder="BIR registered"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="file">Seal image</Label>
          <Input
            ref={fileRef}
            id="file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner className="mr-2" /> : null}
          Save seal
        </Button>
      </form>

      <div className="rounded-2xl border border-border/70 bg-card p-5">
        <p className="font-heading text-xl">Landing preview</p>
        <p className="type-muted mt-1">
          How guests will see the seal beside house details.
        </p>
        <div className="mt-5 rounded-xl bg-muted/50 p-4">
          <p className="type-label">Registered business</p>
          {seal ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${seal.id}`}
                alt={seal.title || "BIR seal"}
                className="mt-3 max-h-32 w-auto object-contain"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={() => {
                  startTransition(async () => {
                    const result = await actionDeleteMedia(seal.id);
                    if (!result.ok) toast.error(result.error);
                    else toast.success("Seal removed");
                  });
                }}
              >
                Remove seal
              </Button>
            </>
          ) : (
            <p className="type-muted mt-3">No seal uploaded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
