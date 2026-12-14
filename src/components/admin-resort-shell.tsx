import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Resort } from "@/lib/types";

const tabs = [
  { id: "property", label: "Property", suffix: "" },
  { id: "page", label: "Public Page", suffix: "/site" },
  { id: "rates", label: "Rates", suffix: "/rates" },
  { id: "photos", label: "Photos", suffix: "/photos" },
  { id: "assistant", label: "AI Assistant", suffix: "/assistant" },
] as const;

export function AdminResortShell({
  resort,
  current,
  children,
}: {
  resort: Resort;
  current: (typeof tabs)[number]["id"];
  children: ReactNode;
}) {
  const base = `/admin/resorts/${resort.id}`;

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-title">{resort.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {resort.location_label || "No location yet"}
          </p>
        </div>
        {resort.slug ? (
          <Button asChild size="sm" variant="outline">
            <Link href={`/${resort.slug}`} target="_blank" rel="noreferrer">
              View Live Site
            </Link>
          </Button>
        ) : null}
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-border/60 pb-3">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            asChild
            size="sm"
            variant={current === tab.id ? "default" : "ghost"}
          >
            <Link href={`${base}${tab.suffix}`}>{tab.label}</Link>
          </Button>
        ))}
      </nav>

      {children}
    </main>
  );
}
