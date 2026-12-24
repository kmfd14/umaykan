export const instant = false;

import { connection } from "next/server";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div>
        <h1 className="font-heading text-4xl text-accent-foreground">
          Accounting
        </h1>
        <p className="mt-2 text-muted-foreground">
          Simple peso ledger for deposits, balances, and extras (Asia/Manila).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Cleared in
          </p>
          <p className="mt-2 font-heading text-3xl text-umay-success">
            {formatPhp(clearedIn)}
          </p>
        </div>
        <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Outstanding balances
          </p>
          <p className="mt-2 font-heading text-3xl text-accent-foreground">
            {formatPhp(openBalance)}
          </p>
        </div>
      </div>

      {ledger.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No ledger lines yet</EmptyTitle>
            <EmptyDescription>
              Deposits and balances appear here after a hold is confirmed.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-card ring-1 ring-foreground/10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Guest</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap">
                    {(entry.paid_at ?? entry.created_at).toString().slice(0, 10)}
                  </TableCell>
                  <TableCell>{entry.guest_name}</TableCell>
                  <TableCell className="capitalize">{entry.kind}</TableCell>
                  <TableCell className="uppercase">{entry.method}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatPhp(entry.amount_centavos)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
