import Link from "next/link";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/owner/dashboard", label: "Dashboard" },
  { href: "/owner/board", label: "Board" },
  { href: "/owner/accounting", label: "Accounting" },
  { href: "/owner/rates", label: "Rates" },
  { href: "/owner/media", label: "Photos" },
  { href: "/owner/site", label: "Public Page" },
  { href: "/owner/payment", label: "Terms & Payment" },
  { href: "/owner/bir", label: "BIR Seal" },
];

export function OwnerNav({
  current,
  resortName = "Owner",
}: {
  current: string;
  resortName?: string;
}) {
  return (
    <header className="border-b border-border/70 bg-card/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-baseline gap-3">
          <Link
            href="/owner/dashboard"
            className="font-heading text-xl tracking-tight text-accent-foreground"
          >
            {resortName}
          </Link>
          <span className="type-eyebrow">Owner</span>
        </div>
        <nav className="flex flex-wrap items-center gap-1">
          {links.map((link) => (
            <Button
              key={link.href}
              asChild
              size="sm"
              variant={current === link.href ? "default" : "ghost"}
            >
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <Button asChild size="sm" variant="outline">
            <Link href="/logout">Sign out</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
