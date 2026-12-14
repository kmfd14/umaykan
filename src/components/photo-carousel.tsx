"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { cn } from "@/lib/utils";

export type CarouselPhoto = {
  id: string;
  title?: string;
};

export function PhotoCarousel({
  photos,
  alt,
  className,
  aspectClass = "aspect-[16/10]",
  roundedClass = "rounded-[1.5rem]",
}: {
  photos: CarouselPhoto[];
  alt: string;
  className?: string;
  aspectClass?: string;
  roundedClass?: string;
}) {
  const [index, setIndex] = useState(0);
  const count = photos.length;

  const photoKey = photos.map((p) => p.id).join("|");

  useEffect(() => {
    setIndex(0);
  }, [photoKey]);

  if (count === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-sm text-muted-foreground",
          aspectClass,
          roundedClass,
          className,
        )}
      >
        No photos yet
      </div>
    );
  }

  const current = photos[Math.min(index, count - 1)]!;
  const go = (next: number) => {
    setIndex(((next % count) + count) % count);
  };
  const stop = (e: MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn("group relative overflow-hidden bg-muted", roundedClass, className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={alt}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/media/${current.id}`}
        alt={current.title || alt}
        className={cn("w-full object-cover", aspectClass)}
        draggable={false}
      />

      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-90 transition hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100"
            onClick={(e) => {
              stop(e);
              go(index - 1);
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-90 transition hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100"
            onClick={(e) => {
              stop(e);
              go(index + 1);
            }}
          >
            ›
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "h-1.5 rounded-full transition",
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/55 hover:bg-white/80",
                )}
                onClick={(e) => {
                  stop(e);
                  setIndex(i);
                }}
              />
            ))}
          </div>
          <p className="absolute top-3 right-3 rounded-full bg-black/45 px-2 py-0.5 text-[0.65rem] text-white">
            {index + 1} / {count}
          </p>
        </>
      ) : null}
    </div>
  );
}
