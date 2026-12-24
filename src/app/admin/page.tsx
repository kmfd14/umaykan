export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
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
  await connection();
  const [owners, resorts] = await Promise.all([listOwners(), listResorts()]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div>
        <h1 className="type-title">Control plane</h1>
        <p className="type-muted mt-2 max-w-2xl text-base">
          Onboard owners (one-to-many resorts), set PSGC locations, bot
          personality, and issue Make API keys.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card className="rounded-3xl">
          <CardHeader className="gap-3">
            <CardTitle className="font-heading text-2xl">Owners</CardTitle>
            <CardDescription className="text-base">
              {owners.length} registered. Invite emails via Resend
            </CardDescription>
            <Button asChild className="mt-1 w-fit">
              <Link href="/admin/owners">Manage owners</Link>
            </Button>
          </CardHeader>
        </Card>
        <Card className="rounded-3xl">
          <CardHeader className="gap-3">
            <CardTitle className="font-heading text-2xl">Resorts</CardTitle>
            <CardDescription className="text-base">
              {resorts.length} properties. PSGC address on create
            </CardDescription>
            <Button asChild className="mt-1 w-fit">
              <Link href="/admin/resorts">Manage resorts</Link>
            </Button>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
