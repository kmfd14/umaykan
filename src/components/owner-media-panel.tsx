"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  actionDeleteMedia,
  actionUploadMedia,
} from "@/app/owner-console-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { MediaAsset } from "@/lib/types";

const SECTIONS = ["hero", "room", "facility", "other"] as const;

export function OwnerMediaPanel({ assets }: { assets: MediaAsset[] }) {
  const [section, setSection] = useState<string>("facility");
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start">
      <form
        className="grid gap-4 rounded-2xl border border-border/70 bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          data.set("section", section);
          startTransition(async () => {
            const result = await actionUploadMedia(data);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Photo uploaded");
            form.reset();
            if (fileRef.current) fileRef.current.value = "";
          });
        }}
      >
        <div>
          <p className="font-heading text-xl">Upload photo</p>
          <p className="type-muted mt-1">JPEG, PNG, or WebP · max 2 MB</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="section">Section</Label>
          <Select value={section} onValueChange={(v) => v && setSection(v)}>
            <SelectTrigger id="section">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SECTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" placeholder="Pool at dusk" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="caption">Caption</Label>
          <Input id="caption" name="caption" placeholder="Optional" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="file">File</Label>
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
          Upload
        </Button>
      </form>

      {assets.length === 0 ? (
        <p className="type-muted rounded-2xl border border-dashed border-border/80 bg-card/60 p-6">
          No photos yet — upload a facility or room shot. They appear in the
          landing preview above.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {assets.map((asset) => (
            <figure
              key={asset.id}
              className="overflow-hidden rounded-xl border border-border/60 bg-card"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${asset.id}`}
                alt={asset.title || asset.section}
                className="aspect-video w-full object-cover"
              />
              <figcaption className="flex items-start justify-between gap-2 p-3">
                <div>
                  <p className="text-sm font-medium">
                    {asset.title || asset.section}
                  </p>
                  <p className="type-muted text-xs">{asset.section}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    startTransition(async () => {
                      const result = await actionDeleteMedia(asset.id);
                      if (!result.ok) toast.error(result.error);
                      else toast.success("Removed");
                    });
                  }}
                >
                  Remove
                </Button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
