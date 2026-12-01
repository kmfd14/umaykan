"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ParallaxHero({
  backgroundUrl,
  children,
  minHeightClass = "min-h-[100svh]",
}: {
  backgroundUrl: string;
  children: ReactNode;
  minHeightClass?: string;
}) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 480);
        layer.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(1.08)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section className={`relative overflow-hidden ${minHeightClass}`}>
      <div
        ref={layerRef}
        className="parallax-layer hero-atmosphere absolute inset-[-8%]"
        style={{
          backgroundImage: `linear-gradient(165deg, rgba(6,78,76,0.55) 0%, rgba(6,40,38,0.72) 45%, rgba(10,24,22,0.88) 100%), url(${backgroundUrl})`,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
        aria-hidden
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}
