import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listOwners } from "@/lib/admin";
import { listResorts } from "@/lib/resorts";

export default async function AdminHomePage() {
  const [owners, resorts] = await Promise.all([listOwners(), listResorts()]);

  return (
    <>
      <AdminNav current="/admin" />
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <div>
          <h1 className="type-title">Control plane</h1>
          <p className="type-muted mt-2">
            Onboard resort clients, set bot personality, and issue Make API keys.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Owners</CardTitle>
              <CardDescription>{owners.length} registered</CardDescription>
              <Button asChild className="mt-2 w-fit">
                <Link href="/admin/owners">Manage owners</Link>
              </Button>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Resorts</CardTitle>
              <CardDescription>{resorts.length} properties</CardDescription>
              <Button asChild className="mt-2 w-fit">
                <Link href="/admin/resorts">Manage resorts</Link>
              </Button>
            </CardHeader>
          </Card>
        </div>
      </main>
    </>
  );
}
