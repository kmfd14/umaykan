export const instant = false;

import { connection } from "next/server";
import { OwnerNav } from "@/components/owner-nav";
import { requireRole } from "@/lib/auth";
import {
  hasCollectibleBalance,
  listBookings,
  listLedger,
} from "@/lib/bookings";
import { formatPhp } from "@/lib/money";
import { getResortForOwner } from "@/lib/resorts";

export default async function AccountingPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <div className="p-8">
        <p>No resort linked to this owner yet.</p>
      </div>
    );
  }
  const [ledger, bookings] = await Promise.all([
    listLedger(resort.id),
    listBookings(resort.id),
  ]);
  const clearedIn = ledger
    .filter((e) => e.status === "cleared" && e.kind !== "refund")
    .reduce((sum, e) => sum + e.amount_centavos, 0);
  const openBalance = bookings
    .filter(hasCollectibleBalance)
    .reduce((sum, b) => sum + b.balance_due_centavos, 0);

  return (
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/accounting" resortName={resort.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl text-umay-lagoon-deep">
          Accounting
        </h1>
        <p className="mt-2 text-umay-ink/70">
          Simple peso ledger for deposits, balances, and extras (Asia/Manila).
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-umay-foam p-5">
            <p className="text-xs uppercase tracking-wide text-umay-ink/45">
              Cleared in
            </p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-3xl text-umay-success">
              {formatPhp(clearedIn)}
            </p>
          </div>
          <div className="rounded-xl bg-umay-foam p-5">
            <p className="text-xs uppercase tracking-wide text-umay-ink/45">
              Outstanding balances
            </p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-3xl text-umay-lagoon-deep">
              {formatPhp(openBalance)}
            </p>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl bg-umay-foam">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-umay-sand-warm/40 text-xs uppercase tracking-wide text-umay-ink/45">
                <tr>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Kind</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-12 text-center text-sm text-umay-ink/55"
                    >
                      No ledger entries yet. Confirmed deposits and balances show
                      up here.
                    </td>
                  </tr>
                ) : (
                  ledger.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-umay-sand/40 last:border-0"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {(entry.paid_at ?? entry.created_at)
                          .toString()
                          .slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">{entry.guest_name}</td>
                      <td className="px-4 py-3 capitalize">{entry.kind}</td>
                      <td className="px-4 py-3 uppercase">{entry.method}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatPhp(entry.amount_centavos)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
