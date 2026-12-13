"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type AppSplashProps = {
  /** When true, keep the splash visible (e.g. login in flight). */
  force?: boolean;
  /** Auto-dismiss after this many ms when not forced. */
  durationMs?: number;
  className?: string;
};

/**
 * Brand splash for platform entry, post-login, and full page refresh.
 * Motion: lagoon wash + wordmark settle. Respects prefers-reduced-motion.
 */
export function AppSplash({
  force = false,
  durationMs = 900,
  className,
}: AppSplashProps) {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (force) {
      setVisible(true);
      setExiting(false);
      return;
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hold = reduced ? Math.min(durationMs, 280) : durationMs;

    const exitTimer = window.setTimeout(() => setExiting(true), hold);
    const hideTimer = window.setTimeout(
      () => setVisible(false),
      hold + (reduced ? 80 : 320),
    );

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [force, durationMs]);

  if (!visible && !force) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading Umaykan"
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-umay-mist",
        "transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
        (exiting && !force) || (!visible && !force)
          ? "pointer-events-none opacity-0"
          : "opacity-100",
        className,
      )}
    >
      <div className="splash-atmosphere absolute inset-0" aria-hidden />
      <div className="splash-mark relative flex flex-col items-center gap-4 px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/umaykan-mark.svg"
          alt="Umaykan"
          width={280}
          height={70}
          className="h-14 w-auto sm:h-16"
        />
        <p className="type-label text-umay-lagoon-deep">Loading</p>
      </div>
    </div>
  );
}
