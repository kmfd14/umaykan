import Link from "next/link";
import { OwnerSignOut } from "@/components/owner-sign-out";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/board", label: "Board" },
  { href: "/accounting", label: "Accounting" },
];

export function OwnerNav({ current }: { current: string }) {
  return (
    <header className="border-b border-[color:var(--bahay-sand-warm)]/40 bg-[color:var(--bahay-foam)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-baseline gap-3">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl text-[color:var(--bahay-lagoon-deep)]">
            Silong
          </Link>
          <span className="text-xs uppercase tracking-[0.18em] text-[color:var(--bahay-palm)]">
            BahayLink
          </span>
        </div>
        <nav className="flex flex-wrap items-center gap-1">
          {links.map((link) => {
            const active = current === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  active
                    ? "rounded-md bg-[color:var(--bahay-lagoon)] px-3 py-1.5 text-sm text-white"
                    : "rounded-md px-3 py-1.5 text-sm text-[color:var(--bahay-ink)] hover:bg-[color:var(--bahay-sand)]/50"
                }
              >
                {link.label}
              </Link>
            );
          })}
          <OwnerSignOut />
        </nav>
      </div>
    </header>
  );
}
