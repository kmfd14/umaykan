export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { AdminNav } from "@/components/admin-nav";
import { Reveal } from "@/components/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminPlatformOverview } from "@/lib/admin";
import { getIntegrationStatus } from "@/lib/integrations";
import { formatPhp } from "@/lib/money";

export default async function AdminHomePage() {
  await connection();
  const overview = await getAdminPlatformOverview();
  const integrations = getIntegrationStatus();

  return (
    <>
      <AdminNav current="/admin" />
      <main className="landing-band mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 md:px-6">
        <Reveal>
          <h1 className="type-title">Control Plane</h1>
          <p className="type-muted mt-2 max-w-2xl text-base">
            Live counts across owners, resorts, and bookings. Onboard operators,
            assign properties, then issue Make credentials from each resort.
          </p>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            label="Owners"
            value={String(overview.ownersTotal)}
            detail={
              overview.ownersTotal === 0
                ? "None registered yet"
                : `${overview.ownersActive} active`
            }
            href="/admin/owners"
            action="Manage owners"
          />
          <Stat
            label="Resorts"
            value={String(overview.resortsTotal)}
            detail={
              overview.resortsTotal === 0
                ? "Create the first property"
                : `${overview.resortsActive} active`
            }
            href="/admin/resorts"
            action="Manage resorts"
          />
          <Stat
            label="Open bookings"
            value={String(overview.bookingsOpen)}
            detail={
              overview.bookingsTotal === 0
                ? "No bookings on the platform"
                : `${overview.bookingsTotal} total`
            }
          />
          <Stat
            label="Open balances"
            value={formatPhp(overview.openBalanceCentavos)}
            detail={
              overview.openBalanceCentavos === 0
                ? "Nothing outstanding"
                : "Across reserved and in-house stays"
            }
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border bg-card">
            <div className="flex items-end justify-between gap-3 border-b border-border/60 px-5 py-4">
              <h2 className="font-heading text-xl tracking-tight capitalize">
                Booking Pipeline
              </h2>
              <p className="type-muted text-xs">All resorts</p>
            </div>
            <ul className="divide-y divide-border/50">
              {overview.bookingsByStatus.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <span className="capitalize text-foreground">{row.label}</span>
                  <span className="font-medium tabular-nums text-accent-foreground">
                    {row.count}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border bg-card">
            <div className="flex items-end justify-between gap-3 border-b border-border/60 px-5 py-4">
              <h2 className="font-heading text-xl tracking-tight capitalize">
                Integrations
              </h2>
            </div>
            <ul className="divide-y divide-border/50 text-sm">
              <li className="flex items-center justify-between gap-3 px-5 py-3">
                <span>Database</span>
                <Badge variant="secondary" className="capitalize">
                  {integrations.database}
                </Badge>
              </li>
              <li className="flex items-center justify-between gap-3 px-5 py-3">
                <span>Owner invite email</span>
                <Badge
                  variant={
                    integrations.resendConfigured ? "secondary" : "outline"
                  }
                >
                  {integrations.resendConfigured ? "Resend ready" : "Not set"}
                </Badge>
              </li>
              <li className="flex items-center justify-between gap-3 px-5 py-3">
                <span>Bootstrap admin env</span>
                <Badge
                  variant={
                    integrations.bootstrapConfigured ? "secondary" : "outline"
                  }
                >
                  {integrations.bootstrapConfigured ? "Configured" : "Optional"}
                </Badge>
              </li>
            </ul>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <RecentList
            title="Recent Owners"
            empty="No owners yet. Register one to start onboarding."
            href="/admin/owners"
            action="View all"
            items={overview.recentOwners.map((owner) => ({
              id: owner.id,
              primary: owner.name,
              secondary: owner.email,
              badge: owner.active ? "Active" : "Off",
              active: owner.active,
            }))}
          />
          <RecentList
            title="Recent Resorts"
            empty="No resorts yet. Create a property and assign an owner."
            href="/admin/resorts"
            action="View all"
            items={overview.recentResorts.map((resort) => ({
              id: resort.id,
              primary: resort.name,
              secondary: resort.location_label || `/${resort.slug ?? "—"}`,
              badge: resort.active ? "Active" : "Off",
              active: resort.active,
              href: `/admin/resorts/${resort.id}`,
            }))}
          />
        </div>
      </main>
    </>
  );
}

function Stat({
  label,
  value,
  detail,
  href,
  action,
}: {
  label: string;
  value: string;
  detail: string;
  href?: string;
  action?: string;
}) {
  return (
    <Reveal>
      <div className="flex h-full flex-col gap-3 rounded-xl border bg-card px-5 py-5">
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </p>
        <p className="font-heading text-3xl tracking-tight text-accent-foreground">
          {value}
        </p>
        <p className="type-muted text-sm">{detail}</p>
        {href && action ? (
          <Button asChild size="sm" variant="outline" className="mt-auto w-fit">
            <Link href={href}>{action}</Link>
          </Button>
        ) : null}
      </div>
    </Reveal>
  );
}

function RecentList({
  title,
  empty,
  href,
  action,
  items,
}: {
  title: string;
  empty: string;
  href: string;
  action: string;
  items: {
    id: string;
    primary: string;
    secondary: string;
    badge: string;
    active: boolean;
    href?: string;
  }[];
}) {
  return (
    <section className="rounded-xl border bg-card">
      <div className="flex items-end justify-between gap-3 border-b border-border/60 px-5 py-4">
        <h2 className="font-heading text-xl tracking-tight capitalize">
          {title}
        </h2>
        <Link
          href={href}
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          {action}
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          {empty}
        </p>
      ) : (
        <ul className="divide-y divide-border/50">
          {items.map((item) => {
            const body = (
              <>
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.primary}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {item.secondary}
                  </p>
                </div>
                <Badge variant={item.active ? "secondary" : "outline"}>
                  {item.badge}
                </Badge>
              </>
            );
            return (
              <li key={item.id}>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center justify-between gap-3 px-5 py-3">
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
