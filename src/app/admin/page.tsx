export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { AdminNav } from "@/components/admin-nav";
import { MockAdminPreview, MockRatesPreview } from "@/components/mock-screenshot";
import { Reveal } from "@/components/reveal";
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
    <>
      <AdminNav current="/admin" />
      <main className="landing-band mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 md:px-6">
        <Reveal>
          <h1 className="type-title">Control plane</h1>
          <p className="type-muted mt-2 max-w-2xl text-base">
            Onboard owners (one-to-many resorts), set PSGC locations, bot
            personality, and issue Make API keys.
          </p>
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2">
          <Reveal delayMs={40}>
            <Card className="rounded-2xl">
              <CardHeader className="gap-3">
                <CardTitle className="font-heading text-2xl">Owners</CardTitle>
                <CardDescription className="text-base">
                  {owners.length} registered. Invite emails via Resend
                </CardDescription>
                <Button asChild size="lg" className="mt-1 h-11 w-fit px-5 text-base">
                  <Link href="/admin/owners">Manage owners</Link>
                </Button>
              </CardHeader>
            </Card>
          </Reveal>
          <Reveal delayMs={90}>
            <Card className="rounded-2xl">
              <CardHeader className="gap-3">
                <CardTitle className="font-heading text-2xl">Resorts</CardTitle>
                <CardDescription className="text-base">
                  {resorts.length} properties. PSGC address on create
                </CardDescription>
                <Button asChild size="lg" className="mt-1 h-11 w-fit px-5 text-base">
                  <Link href="/admin/resorts">Manage resorts</Link>
                </Button>
              </CardHeader>
            </Card>
          </Reveal>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Reveal variant="left">
            <MockAdminPreview />
          </Reveal>
          <Reveal variant="right" delayMs={80}>
            <MockRatesPreview />
          </Reveal>
        </div>
      </main>
    </>
  );
}
