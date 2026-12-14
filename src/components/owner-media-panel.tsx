"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  actionDeleteMedia as ownerDeleteMedia,
  actionUploadMedia as ownerUploadMedia,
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
import type { MediaAsset, RateItem } from "@/lib/types";

const PLACES = [
  { value: "hero", label: "Cover photo" },
  { value: "room", label: "Inside the stay" },
  { value: "facility", label: "Shared spaces" },
  { value: "other", label: "Other" },
] as const;

const MAX_FILES = 12;

type ActionResult = { ok: true } | { ok: false; error: string };

export function OwnerMediaPanel({
  assets,
  stays,
  resortId,
  onUpload,
  onDelete,
}: {
  assets: MediaAsset[];
  stays: RateItem[];
  resortId?: string;
  onUpload?: (formData: FormData) => Promise<ActionResult>;
  onDelete?: (mediaId: string) => Promise<ActionResult>;
}) {
  const uploadMedia = onUpload ?? ownerUploadMedia;
  const deleteMedia =
    onDelete ?? (async (mediaId: string) => ownerDeleteMedia(mediaId));

  const [section, setSection] = useState<string>("room");
  const [stayId, setStayId] = useState<string>(stays[0]?.id ?? "");
  const [pending, startTransition] = useTransition();
  const [progress, setProgress] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stayName = (id: string | null) =>
    stays.find((s) => s.id === id)?.name ?? "Whole property";

  const grouped = useMemo(() => {
    const byStay = new Map<string, MediaAsset[]>();
    const shared: MediaAsset[] = [];
    for (const asset of assets) {
      if (asset.rate_item_id) {
        const list = byStay.get(asset.rate_item_id) ?? [];
        list.push(asset);
        byStay.set(asset.rate_item_id, list);
      } else {
        shared.push(asset);
      }
    }
    return { byStay, shared };
  }, [assets]);

  const uploadMany = (form: HTMLFormElement) => {
    const files = fileRef.current?.files;
    if (!files || files.length === 0) {
      toast.error("Choose one or more photos");
      return;
    }
    if (files.length > MAX_FILES) {
      toast.error(`Upload up to ${MAX_FILES} photos at a time`);
      return;
    }
    const list = Array.from(files);
    const titleBase = String(
      new FormData(form).get("title") ?? "",
    ).trim();
    const caption = String(new FormData(form).get("caption") ?? "");
    const linkStay = stayId || "";

    startTransition(async () => {
      let okCount = 0;
      for (let i = 0; i < list.length; i++) {
        const file = list[i]!;
        setProgress(`Uploading ${i + 1} of ${list.length}…`);
        const data = new FormData();
        data.set("file", file);
        data.set("section", section);
        data.set(
          "title",
          list.length === 1
            ? titleBase || file.name.replace(/\.[^.]+$/, "")
            : titleBase
              ? `${titleBase} ${i + 1}`
              : file.name.replace(/\.[^.]+$/, ""),
        );
        data.set("caption", caption);
        if (linkStay) data.set("rateItemId", linkStay);
        if (resortId) data.set("resortId", resortId);
        const result = await uploadMedia(data);
        if (!result.ok) {
          toast.error(result.error || `Could not upload ${file.name}`);
          setProgress(null);
          return;
        }
        okCount += 1;
      }
      setProgress(null);
      toast.success(
        okCount === 1
          ? "Photo uploaded"
          : `${okCount} photos uploaded${linkStay ? ` to ${stayName(linkStay)}` : ""}`,
      );
      form.reset();
      if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start">
      <form
        className="grid gap-4 rounded-2xl border border-border/70 bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          uploadMany(e.currentTarget);
        }}
      >
        <div>
          <p className="font-heading text-xl">Upload photos</p>
          <p className="type-muted mt-1">
            JPEG, PNG, or WebP, max 5 MB each, up to {MAX_FILES} at once
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="stay">Link to a stay</Label>
          <Select
            value={stayId || "__none__"}
            onValueChange={(v) => {
              const next = v === "__none__" ? "" : v || "";
              setStayId(next);
              if (next && section === "hero") setSection("room");
            }}
          >
            <SelectTrigger id="stay">
              <SelectValue placeholder="Whole property" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="__none__">Whole property</SelectItem>
                {stays.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Link photos to a room or villa so guests see a carousel on your
            page and while booking.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="section">Where it belongs</Label>
          <Select value={section} onValueChange={(v) => v && setSection(v)}>
            <SelectTrigger id="section">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PLACES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title (optional)</Label>
          <Input
            id="title"
            name="title"
            placeholder="Pool at dusk"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="caption">Caption (optional)</Label>
          <Input id="caption" name="caption" placeholder="Optional" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="file">Photos</Label>
          <Input
            ref={fileRef}
            id="file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            required
          />
        </div>
        {progress ? (
          <p className="text-sm text-muted-foreground">{progress}</p>
        ) : null}
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner className="mr-2" /> : null}
          {pending ? "Uploading…" : "Upload photos"}
        </Button>
        {stays.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add a room or villa on Rates first if you want stay carousels.
          </p>
        ) : null}
      </form>

      <div className="flex flex-col gap-8">
        {stays.map((stay) => {
          const list = grouped.byStay.get(stay.id) ?? [];
          return (
            <StayPhotoGroup
              key={stay.id}
              title={stay.name}
              subtitle={`${list.length} photo${list.length === 1 ? "" : "s"}`}
              assets={list}
              pending={pending}
              onDelete={deleteMedia}
            />
          );
        })}
        <StayPhotoGroup
          title="Whole property"
          subtitle="Cover and shared shots not linked to a stay"
          assets={grouped.shared}
          pending={pending}
          onDelete={deleteMedia}
        />
      </div>
    </div>
  );
}

function StayPhotoGroup({
  title,
  subtitle,
  assets,
  pending,
  onDelete,
}: {
  title: string;
  subtitle: string;
  assets: MediaAsset[];
  pending: boolean;
  onDelete: (mediaId: string) => Promise<ActionResult>;
}) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card/80 p-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <h2 className="font-heading text-xl">{title}</h2>
          <p className="type-muted text-xs">{subtitle}</p>
        </div>
      </div>
      {assets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
          No photos here yet. Select this stay above and upload several at once.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {assets.map((asset) => (
            <figure
              key={asset.id}
              className="overflow-hidden rounded-xl border border-border/60 bg-background"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${asset.id}`}
                alt={asset.title || title}
                className="aspect-video w-full object-cover"
              />
              <figcaption className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {asset.title || "Untitled"}
                  </p>
                  <p className="type-muted text-xs">
                    {PLACES.find((p) => p.value === asset.section)?.label ??
                      asset.section}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    void (async () => {
                      const result = await onDelete(asset.id);
                      if (!result.ok) toast.error(result.error);
                      else toast.success("Removed");
                    })();
                  }}
                >
                  Remove
                </Button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
