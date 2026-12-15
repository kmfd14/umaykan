"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Clickable payment QR that opens a larger preview dialog. */
export function PaymentQrPreview({
  src,
  alt = "Payment QR",
  className = "mx-auto mt-4 max-h-48 w-auto rounded-lg bg-white p-3 object-contain",
}: {
  src: string;
  alt?: string;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="mx-auto mt-4 block cursor-zoom-in rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Open payment QR preview"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className={className.replace(/^mx-auto mt-4\s*/, "")} />
          <span className="mt-2 block text-center text-xs text-muted-foreground">
            Tap to enlarge
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm border-none bg-transparent p-0 shadow-none sm:max-w-md">
        <DialogTitle className="sr-only">Payment QR preview</DialogTitle>
        <DialogDescription className="sr-only">
          Enlarged payment QR code. Pinch or zoom if needed.
        </DialogDescription>
        <div className="rounded-xl bg-white p-4 shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="mx-auto max-h-[min(80vh,28rem)] w-full object-contain"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
