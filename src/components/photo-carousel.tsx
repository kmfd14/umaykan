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
  initialIndex = 0,
  showControls = true,
}: {
  photos: CarouselPhoto[];
  alt: string;
  className?: string;
  aspectClass?: string;
  roundedClass?: string;
  initialIndex?: number;
  showControls?: boolean;
}) {
  const count = photos.length;
  const start = Math.min(Math.max(0, initialIndex), Math.max(0, count - 1));
  const [index, setIndex] = useState(start);
  const [direction, setDirection] = useState<1 | -1>(1);

  const photoKey = photos.map((p) => p.id).join("|");

  useEffect(() => {
    setIndex(start);
    setDirection(1);
  }, [photoKey, start]);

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

  const go = (next: number) => {
    const wrapped = ((next % count) + count) % count;
    if (wrapped === index) return;
    const forward =
      wrapped === (index + 1) % count ||
      (wrapped > index && !(index === 0 && wrapped === count - 1));
    setDirection(forward ? 1 : -1);
    setIndex(wrapped);
  };
  const stop = (e: MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn(
        "group relative overflow-hidden bg-muted",
        roundedClass,
        className,
      )}
      role="region"
      aria-roledescription="carousel"
      aria-label={alt}
    >
      <div className={cn("relative w-full overflow-hidden", aspectClass)}>
        {photos.map((photo, i) => {
          const active = i === index;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={photo.id}
              src={`/api/media/${photo.id}`}
              alt={photo.title || alt}
              draggable={false}
              aria-hidden={!active}
              className={cn(
                "absolute inset-0 h-full w-full object-cover motion-safe:transition-[opacity,transform] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.33,1,0.32,1)]",
                active
                  ? "z-[1] translate-x-0 scale-100 opacity-100"
                  : cn(
                      "pointer-events-none z-0 scale-[1.02] opacity-0",
                      direction === 1
                        ? "translate-x-8 motion-reduce:translate-x-0 motion-reduce:scale-100"
                        : "-translate-x-8 motion-reduce:translate-x-0 motion-reduce:scale-100",
                    ),
              )}
            />
          );
        })}
      </div>

      {count > 1 && showControls ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            className="absolute top-1/2 left-2 z-[2] flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-90 transition hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100"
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
            className="absolute top-1/2 right-2 z-[2] flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-90 transition hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100"
            onClick={(e) => {
              stop(e);
              go(index + 1);
            }}
          >
            ›
          </button>
          <div className="absolute inset-x-0 bottom-3 z-[2] flex justify-center gap-1.5">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  "h-1.5 rounded-full transition-[width,background-color] duration-500",
                  i === index
                    ? "w-5 bg-white"
                    : "w-1.5 bg-white/55 hover:bg-white/80",
                )}
                onClick={(e) => {
                  stop(e);
                  go(i);
                }}
              />
            ))}
          </div>
          <p className="absolute top-3 right-3 z-[2] rounded-full bg-black/45 px-2 py-0.5 text-[0.65rem] text-white tabular-nums">
            {index + 1} / {count}
          </p>
        </>
      ) : null}
    </div>
  );
}
