import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { CreateResortForm } from "@/components/create-resort-form";
import { Badge } from "@/components/ui/badge";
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
  const [resorts, owners] = await Promise.all([listResorts(), listOwners()]);

  return (
    <>
      <AdminNav current="/admin/resorts" />
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <div>
          <h1 className="type-title">Resorts</h1>
          <p className="type-muted mt-2">
            Each resort gets a public slug and Make credentials.
          </p>
        </div>
        <CreateResortForm owners={owners} />
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {resorts.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.name}</TableCell>
                  <TableCell className="font-mono text-xs">
                    /{r.slug ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.active ? "secondary" : "outline"}>
                      {r.active ? "Active" : "Off"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/admin/resorts/${r.id}`}
                      className="text-sm text-primary underline-offset-4 hover:underline"
                    >
                      Open
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </main>
    </>
  );
}
