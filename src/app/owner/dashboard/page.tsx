export const instant = false;

import type { ReactNode } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { OwnerNav } from "@/components/owner-nav";
import { Reveal } from "@/components/reveal";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { BOARD_COLUMNS, statusLabel } from "@/lib/booking-status";
import {
  hasCollectibleBalance,
  listBookings,
  manilaToday,
} from "@/lib/bookings";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { getResortForOwner } from "@/lib/resorts";
import type { BookingWithMoney } from "@/lib/types";

export default async function DashboardPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <div className="p-8">
        <p>No resort linked to this owner yet. Ask a platform admin.</p>
      </div>
    );
  }

  const bookings = await listBookings(resort.id);
  const today = manilaToday();
  const active = bookings.filter((b) => b.status !== "cancelled");

  const arrivals = active.filter((b) => b.check_in === today);
  const departures = active.filter((b) => b.check_out === today);
  const inHouse = active.filter((b) => b.status === "checked_in");
  const openBalances = bookings.filter(hasCollectibleBalance);
  const openBalanceCentavos = openBalances.reduce(
    (sum, b) => sum + b.balance_due_centavos,
    0,
  );

  const pipeline = BOARD_COLUMNS.map((col) => ({
    status: col.status,
    label: col.label,
    count: bookings.filter((b) => b.status === col.status).length,
  }));

  const upcoming = [...active]
    .filter((b) => b.check_in > today && b.status !== "checked_out")
    .sort((a, b) => a.check_in.localeCompare(b.check_in))
    .slice(0, 8);

  const recent = [...active]
    .sort(
      (a, b) =>
        String(b.updated_at).localeCompare(String(a.updated_at)),
    )
    .slice(0, 10);

  return (
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/dashboard" resortName={resort.name} />
      <main className="landing-band mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <h1 className="font-heading text-4xl text-umay-lagoon-deep">
            Today at {resort.name}
          </h1>
          <p className="mt-2 text-umay-ink/70">
            {resort.location_label ? `${resort.location_label}. ` : null}
            Manila calendar {today}.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Arrivals"
            value={String(arrivals.length)}
            detail={
              arrivals.length === 0
                ? "None checking in today"
                : `${paxTotal(arrivals)} guests expected`
            }
          />
          <Metric
            label="Departures"
            value={String(departures.length)}
            detail={
              departures.length === 0
                ? "None checking out today"
                : `${paxTotal(departures)} guests leaving`
            }
          />
          <Metric
            label="In house"
            value={String(inHouse.length)}
            detail={
              inHouse.length === 0
                ? "No checked-in stays"
                : `${paxTotal(inHouse)} guests on property`
            }
          />
          <Metric
            label="Open balance"
            value={formatPhp(openBalanceCentavos)}
            detail={
              openBalances.length === 0
                ? "All collectible balances clear"
                : `${openBalances.length} booking${openBalances.length === 1 ? "" : "s"} owing`
            }
            href="/owner/accounting"
            action="Open accounting"
          />
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <Panel
            title="Today's Movements"
            actionHref="/owner/board"
            actionLabel="Open board"
          >
            {arrivals.length === 0 && departures.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-umay-ink/55">
                No arrivals or departures on the Manila calendar today.
              </p>
            ) : (
              <div className="divide-y divide-umay-sand-warm/40">
                <MovementGroup
                  title="Arrivals"
                  bookings={arrivals}
                  empty="None"
                />
                <MovementGroup
                  title="Departures"
                  bookings={departures}
                  empty="None"
                />
              </div>
            )}
          </Panel>

          <Panel
            title="Booking Pipeline"
            actionHref="/owner/board"
            actionLabel="Manage"
          >
            <ul className="divide-y divide-umay-sand-warm/40">
              {pipeline.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <span className="text-umay-ink">{row.label}</span>
                  <span className="font-medium tabular-nums text-umay-lagoon-deep">
                    {row.count}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel
            title="Collectible Balances"
            actionHref="/owner/accounting"
            actionLabel="Ledger"
          >
            {openBalances.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-umay-ink/55">
                No outstanding balances on reserved or confirmed stays.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5">Guest</TableHead>
                    <TableHead>Stay</TableHead>
                    <TableHead className="pr-5 text-right">Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {openBalances
                    .slice()
                    .sort(
                      (a, b) =>
                        b.balance_due_centavos - a.balance_due_centavos,
                    )
                    .slice(0, 8)
                    .map((b) => (
                      <TableRow key={b.id}>
                        <TableCell className="px-5 font-medium">
                          <div>{b.guest_name}</div>
                          <dl className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-umay-ink/55">
                            <div>
                              <dt className="sr-only">Status</dt>
                              <dd>{statusLabel(b.status)}</dd>
                            </div>
                            {b.unit_label ? (
                              <div>
                                <dt className="sr-only">Unit</dt>
                                <dd>{b.unit_label}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </TableCell>
                        <TableCell className="text-umay-ink/70">
                          {formatStayRange(b.check_in, b.check_out)}
                        </TableCell>
                        <TableCell className="pr-5 text-right font-medium tabular-nums text-umay-lagoon-deep">
                          {formatPhp(b.balance_due_centavos)}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </Panel>

          <Panel
            title="Upcoming Check-ins"
            actionHref="/owner/board"
            actionLabel="Board"
          >
            {upcoming.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-umay-ink/55">
                No future check-ins in the pipeline yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5">Guest</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead className="pr-5 text-right">Pax</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {upcoming.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="px-5 font-medium">
                        <div>{b.guest_name}</div>
                        <dl className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-umay-ink/55">
                          <div>
                            <dt className="sr-only">Status</dt>
                            <dd>{statusLabel(b.status)}</dd>
                          </div>
                          {b.unit_label ? (
                            <div>
                              <dt className="sr-only">Unit</dt>
                              <dd>{b.unit_label}</dd>
                            </div>
                          ) : null}
                        </dl>
                      </TableCell>
                      <TableCell className="tabular-nums text-umay-ink/70">
                        {b.check_in}
                      </TableCell>
                      <TableCell className="pr-5 text-right tabular-nums">
                        {b.guests_count}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Panel>
        </div>

        <section className="mt-6 overflow-hidden rounded-xl bg-umay-foam">
          <div className="flex items-end justify-between gap-3 border-b border-umay-sand-warm/40 px-5 py-4">
            <h2 className="font-heading text-xl tracking-tight">
              Recent Bookings
            </h2>
            <Link
              href="/owner/board"
              className="text-sm text-umay-lagoon underline-offset-4 hover:underline"
            >
              Open board
            </Link>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-5">Guest</TableHead>
                <TableHead>Stay</TableHead>
                <TableHead className="text-right">Pax</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-umay-ink/55"
                  >
                    No bookings yet. Seed demo data or wait for guest inquiries.
                  </TableCell>
                </TableRow>
              ) : (
                recent.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="px-5 font-medium">
                      <div>{b.guest_name}</div>
                      {b.unit_label ? (
                        <div className="text-xs text-umay-ink/55">
                          {b.unit_label}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-umay-ink/70">
                      {formatStayRange(b.check_in, b.check_out)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {b.guests_count}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{statusLabel(b.status)}</Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-right font-medium tabular-nums text-umay-lagoon-deep">
                      {b.balance_due_centavos > 0
                        ? formatPhp(b.balance_due_centavos)
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </section>
      </main>
    </div>
  );
}

function paxTotal(bookings: BookingWithMoney[]): number {
  return bookings.reduce((sum, b) => sum + b.guests_count, 0);
}

function Metric({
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
    <div className="flex h-full flex-col gap-2 rounded-xl bg-umay-foam p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-umay-ink/45">
        {label}
      </p>
      <p className="font-heading text-3xl tracking-tight text-umay-lagoon-deep tabular-nums">
        {value}
      </p>
      <p className="text-sm text-umay-ink/70">{detail}</p>
      {href && action ? (
        <Link
          href={href}
          className="mt-auto pt-1 text-sm text-umay-lagoon underline-offset-4 hover:underline"
        >
          {action}
        </Link>
      ) : null}
    </div>
  );
}

function Panel({
  title,
  actionHref,
  actionLabel,
  children,
}: {
  title: string;
  actionHref?: string;
  actionLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl bg-umay-foam">
      <div className="flex items-end justify-between gap-3 border-b border-umay-sand-warm/40 px-5 py-4">
        <h2 className="font-heading text-xl tracking-tight">{title}</h2>
        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            className="text-sm text-umay-lagoon underline-offset-4 hover:underline"
          >
            {actionLabel}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function MovementGroup({
  title,
  bookings,
  empty,
}: {
  title: string;
  bookings: BookingWithMoney[];
  empty: string;
}) {
  return (
    <div className="px-5 py-4">
      <h3 className="text-xs font-medium uppercase tracking-wide text-umay-ink/45">
        {title}
      </h3>
      {bookings.length === 0 ? (
        <p className="mt-3 text-sm text-umay-ink/55">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {bookings.map((b) => (
            <li
              key={b.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
            >
              <div className="min-w-0">
                <p className="font-medium text-umay-ink">{b.guest_name}</p>
                <dl className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-umay-ink/60">
                  <div>
                    <dt className="sr-only">Guests</dt>
                    <dd>{b.guests_count} pax</dd>
                  </div>
                  {b.unit_label ? (
                    <div>
                      <dt className="sr-only">Unit</dt>
                      <dd>{b.unit_label}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="sr-only">Status</dt>
                    <dd>{statusLabel(b.status)}</dd>
                  </div>
                </dl>
              </div>
              {b.balance_due_centavos > 0 ? (
                <p className="text-sm font-medium tabular-nums text-umay-lagoon-deep">
                  {formatPhp(b.balance_due_centavos)} due
                </p>
              ) : (
                <p className="text-sm text-umay-ink/55">Settled</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
