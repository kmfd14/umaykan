export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import {
  hasCollectibleBalance,
  listBookings,
  manilaToday,
} from "@/lib/bookings";
import { statusLabel } from "@/lib/booking-status";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { getResortForOwner } from "@/lib/resorts";

export default async function DashboardPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No resort linked</EmptyTitle>
          <EmptyDescription>
            Ask a platform admin to assign a property to this owner account.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const bookings = await listBookings(resort.id);
  const today = manilaToday();
  const arrivals = bookings.filter(
    (b) => b.check_in === today && b.status !== "cancelled",
  );
  const departures = bookings.filter(
    (b) => b.check_out === today && b.status !== "cancelled",
  );
  const openBalances = bookings.filter(hasCollectibleBalance);
  const recent = [...bookings]
    .filter((b) => b.status !== "cancelled")
    .sort((a, b) => a.check_in.localeCompare(b.check_in))
    .slice(0, 6);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div>
        <p className="text-sm text-primary">{resort.location_label}</p>
        <h1 className="mt-1 font-heading text-4xl text-accent-foreground">
          Today at {resort.name}
        </h1>
        <p className="mt-2 text-muted-foreground">Manila calendar · {today}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat
          title="Arrivals"
          value={String(arrivals.length)}
          detail={
            arrivals[0]
              ? `${arrivals[0].guest_name} · ${arrivals[0].guests_count} pax`
              : "No arrivals today"
          }
        />
        <Stat
          title="Departures"
          value={String(departures.length)}
          detail={
            departures[0]
              ? departures[0].balance_due_centavos > 0
                ? `${departures[0].guest_name} · ${formatPhp(departures[0].balance_due_centavos)} still due`
                : `${departures[0].guest_name} · balance settled`
              : "No departures today"
          }
        />
        <Stat
          title="Open balances"
          value={String(openBalances.length)}
          detail={
            openBalances[0]
              ? `${openBalances[0].guest_name} owes ${formatPhp(openBalances[0].balance_due_centavos)}`
              : "All clear"
          }
        />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-heading text-2xl">Recent bookings</h2>
          <Button asChild size="sm" variant="outline">
            <Link href="/owner/board">Open board</Link>
          </Button>
        </div>
        {recent.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No bookings yet</EmptyTitle>
              <EmptyDescription>
                Holds from the public book form or Make land here after a guest
                inquires.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-y divide-border/70 overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
            {recent.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{b.guest_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatStayRange(b.check_in, b.check_out)} ·{" "}
                    {statusLabel(b.status)}
                  </p>
                </div>
                <p className="text-sm font-medium text-accent-foreground">
                  {b.status === "inquiry"
                    ? `${formatPhp(b.deposit_amount_centavos)} deposit`
                    : b.balance_due_centavos > 0
                      ? `${formatPhp(b.balance_due_centavos)} due`
                      : "Paid"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardDescription className="uppercase tracking-wide">
          {title}
        </CardDescription>
        <CardTitle className="font-heading text-4xl">{value}</CardTitle>
        <CardDescription>{detail}</CardDescription>
      </CardHeader>
    </Card>
  );
}
