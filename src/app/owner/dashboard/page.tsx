export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { MockBoardPreview } from "@/components/mock-screenshot";
import { OwnerNav } from "@/components/owner-nav";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import {
  hasCollectibleBalance,
  listBookings,
  manilaToday,
} from "@/lib/bookings";
import { formatStayRange } from "@/lib/dates";
import { formatPhp } from "@/lib/money";
import { getResortForOwner } from "@/lib/resorts";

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
    <div className="min-h-full bg-[color:var(--bahay-mist)]">
      <OwnerNav current="/owner/dashboard" resortName={resort.name} />
      <main className="landing-band mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <p className="text-sm text-[color:var(--bahay-palm)]">
            {resort.location_label}
          </p>
          <h1 className="mt-1 font-heading text-4xl text-[color:var(--bahay-lagoon-deep)]">
            Today at {resort.name}
          </h1>
          <p className="mt-2 text-[color:var(--bahay-ink)]/70">
            Manila calendar · {today}
          </p>
        </Reveal>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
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
                ? `${departures[0].guest_name} · settled`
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

        <section className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-heading text-2xl">Recent bookings</h2>
              <Link
                href="/owner/board"
                className="text-sm text-[color:var(--bahay-lagoon)] underline-offset-4 hover:underline"
              >
                Open board
              </Link>
            </div>
            <ul className="divide-y divide-[color:var(--bahay-sand-warm)]/40 rounded-xl bg-[color:var(--bahay-foam)]">
              {recent.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <div>
                    <p className="font-medium">{b.guest_name}</p>
                    <p className="text-sm text-[color:var(--bahay-ink)]/60">
                      {formatStayRange(b.check_in, b.check_out)} · {b.status}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-[color:var(--bahay-lagoon-deep)]">
                    {formatPhp(b.balance_due_centavos)} due
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <Reveal variant="right" delayMs={80}>
            <MockBoardPreview />
          </Reveal>
        </section>
      </main>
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
    <div className="rounded-xl bg-[color:var(--bahay-foam)] p-5">
      <p className="text-xs uppercase tracking-wide text-[color:var(--bahay-ink)]/45">
        {title}
      </p>
      <p className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[color:var(--bahay-lagoon-deep)]">
        {value}
      </p>
      <p className="mt-2 text-sm text-[color:var(--bahay-ink)]/70">{detail}</p>
    </div>
  );
}
