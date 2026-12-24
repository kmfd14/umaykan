import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PublicNav({
  tone = "light",
  links,
}: {
  tone?: "light" | "dark";
  links?: { href: string; label: string }[];
}) {
  const items = links ?? [
    { href: "/guest", label: "Guest Booking" },
    { href: "/login", label: "Login" },
  ];
  const dark = tone === "dark";

  return (
    <div className="sticky top-3 z-40 px-4 pt-3">
      <nav
        className={cn(
          "mx-auto flex max-w-6xl flex-col gap-2 rounded-3xl border px-3 py-2 shadow-sm backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:rounded-full",
          dark
            ? "border-white/15 bg-umay-ink/80 text-white"
            : "border-border/70 bg-card/90 text-foreground",
        )}
      >
        <Link
          href="/"
          className={cn(
            "rounded-full px-3 py-1 font-heading text-lg tracking-tight",
            dark ? "text-white" : "text-accent-foreground",
          )}
        >
          Umaykan
        </Link>
        <div className="flex flex-wrap items-center gap-1 sm:justify-end">
          {items.map((item) => (
            <Button
              key={item.href}
              asChild
              size="sm"
              variant={item.href === "/login" ? "default" : "ghost"}
              className={
                dark && item.href !== "/login"
                  ? "text-white hover:bg-white/10 hover:text-white"
                  : undefined
              }
            >
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
        </div>
      </nav>
    </div>
  );
}
