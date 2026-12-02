import Link from "next/link";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/owners", label: "Owners" },
  { href: "/admin/resorts", label: "Resorts" },
];

export function AdminNav({ current }: { current: string }) {
  return (
    <header className="border-b border-border/70 bg-card">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div className="flex items-baseline gap-3">
          <Link
            href="/admin"
            className="font-heading text-2xl tracking-tight text-accent-foreground"
          >
            Umaykan Admin
          </Link>
        </div>
        <nav className="flex flex-wrap items-center gap-2">
          {links.map((link) => (
            <Button
              key={link.href}
              asChild
              size="lg"
              className="h-10 px-4 text-base"
              variant={current === link.href ? "default" : "ghost"}
            >
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <Button asChild size="lg" variant="outline" className="h-10 px-4 text-base">
            <Link href="/logout">Sign out</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
