export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { AdminNav } from "@/components/admin-nav";
import { CreateResortForm } from "@/components/create-resort-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listOwners } from "@/lib/admin";
import { listResorts } from "@/lib/resorts";

export default async function AdminResortsPage() {
  await connection();
  const [resorts, owners] = await Promise.all([listResorts(), listOwners()]);

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:px-6">
        <div>
          <h1 className="type-title">Resorts</h1>
          <p className="type-muted mt-2 text-base">
            Each resort gets a public slug, PSGC location, and Make credentials.
            Owners may hold more than one property.
          </p>
        </div>
        <CreateResortForm owners={owners} />
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-base">Name</TableHead>
                <TableHead className="text-base">Location</TableHead>
                <TableHead className="text-base">Slug</TableHead>
                <TableHead className="text-base">Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {resorts.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={5}
                    className="h-28 whitespace-normal px-4 text-center text-base text-muted-foreground"
                  >
                    No resorts yet. Create one with the form above.
                  </TableCell>
                </TableRow>
              ) : (
                resorts.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-base">{r.name}</TableCell>
                    <TableCell className="max-w-[16rem] truncate text-sm text-muted-foreground">
                      {r.location_label || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      /{r.slug ?? "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.active ? "secondary" : "outline"}>
                        {r.active ? "Active" : "Off"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        asChild
                        size="lg"
                        variant="outline"
                        className="h-10 px-4"
                      >
                        <Link href={`/admin/resorts/${r.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  );
}
