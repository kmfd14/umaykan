import { cn } from "@/lib/utils";

/**
 * In-app Umaykan mark + name. Uses Fredoka via `font-heading`
 * (SVG-as-img cannot inherit next/font).
 */
export function BrandWordmark({
  className,
  markClassName,
  textClassName,
}: {
  className?: string;
  markClassName?: string;
  textClassName?: string;
}) {
  return (
    <div
      className={cn("flex items-center gap-3", className)}
      aria-label="Umaykan"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 72 72"
        className={cn("size-12 shrink-0 sm:size-14", markClassName)}
        aria-hidden
      >
        <circle cx="36" cy="36" r="36" fill="#0B6E6B" />
        <path
          d="M22 48 V24 h8 l10 16 10-16 h8 v24 h-8 V34 l-10 15-10-15 v14z"
          fill="#F3EDE3"
        />
      </svg>
      <span
        className={cn(
          "font-heading text-3xl font-semibold tracking-tight text-umay-ink sm:text-4xl",
          textClassName,
        )}
      >
        Umaykan
      </span>
    </div>
  );
}
