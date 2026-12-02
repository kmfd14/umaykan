export const instant = false;

import { connection } from "next/server";
import { AdminNav } from "@/components/admin-nav";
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
    <>
      <AdminNav current="/admin/owners" />
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:px-6">
        <div>
          <h1 className="type-title">Owners</h1>
          <p className="type-muted mt-2 text-base">
            Register operators. Each owner can be assigned multiple resorts.
          </p>
        </div>
        <CreateOwnerForm />
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {owners.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.name}</TableCell>
                  <TableCell>{o.email}</TableCell>
                  <TableCell>{o.active ? "Active" : "Off"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  );
}
