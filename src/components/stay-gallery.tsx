"use client";

import { useState } from "react";
import { PhotoCarousel, type CarouselPhoto } from "@/components/photo-carousel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { Dialog as DialogPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StayGallery({
  photos,
  resortName,
}: {
  photos: CarouselPhoto[];
  resortName: string;
}) {
  const [open, setOpen] = useState(false);
  const [startIndex, setStartIndex] = useState(0);

  if (photos.length === 0) return null;

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {photos.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            className="group relative overflow-hidden rounded-2xl text-left shadow-sm ring-1 ring-border/50 transition focus-visible:ring-2 focus-visible:ring-umay-lagoon focus-visible:outline-none"
            onClick={() => {
              setStartIndex(i);
              setOpen(true);
            }}
            aria-label={`Open photo ${i + 1} of ${photos.length}${photo.title ? `: ${photo.title}` : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${photo.id}`}
              alt={photo.title || `${resortName} photo ${i + 1}`}
              className="aspect-video w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/15" />
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPortal>
          <DialogOverlay className="bg-black/70 supports-backdrop-filter:backdrop-blur-sm" />
          <DialogPrimitive.Content
            data-slot="dialog-content"
            className={cn(
              "fixed top-1/2 left-1/2 z-50 w-[min(96vw,56rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-umay-ink p-3 text-white shadow-lg outline-none",
              "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            )}
          >
            <DialogTitle className="sr-only">Inside the stay</DialogTitle>
            <DialogDescription className="sr-only">
              Browse photos of {resortName}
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
            <PhotoCarousel
              key={`${open}-${startIndex}-${photos.map((p) => p.id).join("|")}`}
              photos={photos}
              alt={`${resortName} gallery`}
              initialIndex={startIndex}
              roundedClass="rounded-xl"
              aspectClass="aspect-[4/3] sm:aspect-[16/10]"
              className="bg-black/40"
            />
            <p className="mt-2 px-1 text-center text-xs text-white/70">
              Use the arrows or dots to see every photo
            </p>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </>
  );
}
