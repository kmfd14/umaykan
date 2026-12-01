"use client";

import { Reveal } from "@/components/reveal";
import type { MediaAsset } from "@/lib/types";

export function LandingPhotoPreview({
  resortName,
  tagline,
  heroUrl,
  assets,
}: {
  resortName: string;
  tagline: string;
  heroUrl: string;
  assets: MediaAsset[];
}) {
  const gallery = assets.filter((a) => a.section !== "hero" && a.section !== "bir_seal");
  const hero =
    assets.find((a) => a.section === "hero")?.id != null
      ? `/api/media/${assets.find((a) => a.section === "hero")!.id}`
      : heroUrl;

  return (
    <Reveal variant="scale">
      <div className="mock-chrome">
        <div className="mock-chrome-bar">
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="ml-2 text-xs text-muted-foreground">
            Guest landing preview
          </span>
        </div>
        <div className="relative overflow-hidden">
          <div
            className="relative flex min-h-[12rem] flex-col justify-end px-5 pb-5 pt-10 text-white"
            style={{
              backgroundImage: `linear-gradient(120deg, rgba(6,78,76,0.78), rgba(26,43,36,0.5)), url(${hero})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <p className="text-[0.65rem] tracking-[0.22em] text-secondary uppercase">
              Preview
            </p>
            <p className="font-heading text-2xl leading-tight">{resortName}</p>
            <p className="mt-1 text-sm text-white/85">{tagline}</p>
          </div>
          <div className="grid gap-2 bg-card p-4 sm:grid-cols-3">
            {gallery.length === 0 ? (
              <p className="type-muted sm:col-span-3">
                Upload facility or room photos — they appear here in a three-up
                gallery on your public page.
              </p>
            ) : (
              gallery.slice(0, 6).map((asset) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={asset.id}
                  src={`/api/media/${asset.id}`}
                  alt={asset.title || asset.section}
                  className="aspect-video w-full rounded-lg object-cover"
                />
              ))
            )}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
