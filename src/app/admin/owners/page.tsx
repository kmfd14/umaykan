export const instant = false;

import { connection } from "next/server";
import { CreateOwnerForm } from "@/components/create-owner-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listOwners } from "@/lib/admin";

export default async function AdminOwnersPage() {
  await connection();
  const owners = await listOwners();

  return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div>
          <h1 className="type-title">Owners</h1>
          <p className="type-muted mt-2 text-base">
            Register operators. Each owner can be assigned multiple resorts.
          </p>
        </div>
        <CreateOwnerForm />
        <div className="overflow-hidden rounded-3xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {owners.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground">
                    No owners yet. Invite the first operator above.
                  </TableCell>
                </TableRow>
              ) : (
                owners.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>{o.name}</TableCell>
                    <TableCell>{o.email}</TableCell>
                    <TableCell>{o.active ? "Active" : "Off"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
  );
}
