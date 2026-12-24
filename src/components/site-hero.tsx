import type { ReactNode } from "react";

export function SiteHero({
  backgroundUrl,
  children,
  minHeightClass = "min-h-[78svh]",
}: {
  backgroundUrl: string;
  children: ReactNode;
  minHeightClass?: string;
}) {
  return (
    <section className={`relative overflow-hidden ${minHeightClass}`}>
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(165deg, rgba(6,78,76,0.58) 0%, rgba(6,40,38,0.74) 48%, rgba(10,24,22,0.9) 100%), url(${backgroundUrl})`,
        }}
        aria-hidden
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}
