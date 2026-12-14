import { BrandWordmark } from "@/components/brand-wordmark";

/**
 * Server-safe splash for Next.js `loading.tsx` (no client hooks).
 */
export function SplashFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading Umaykan"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-umay-mist"
    >
      <div className="splash-atmosphere absolute inset-0" aria-hidden />
      <div className="splash-mark relative flex flex-col items-center gap-4 px-6">
        <BrandWordmark />
        <p className="type-label text-umay-lagoon-deep">Loading</p>
      </div>
    </div>
  );
}
