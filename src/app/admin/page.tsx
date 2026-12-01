import Link from "next/link";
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
  const [owners, resorts] = await Promise.all([listOwners(), listResorts()]);

  return (
    <>
      <AdminNav current="/admin" />
      <main className="landing-band mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8">
        <Reveal>
          <h1 className="type-title">Control plane</h1>
          <p className="type-muted mt-2 max-w-2xl text-base">
            Onboard resort clients, set bot personality, and issue Make API keys.
            Dummy screenshots show how dense admin work can still feel modern.
          </p>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2">
          <Reveal delayMs={40}>
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Owners</CardTitle>
                <CardDescription>{owners.length} registered</CardDescription>
                <Button asChild className="mt-2 w-fit">
                  <Link href="/admin/owners">Manage owners</Link>
                </Button>
              </CardHeader>
            </Card>
          </Reveal>
          <Reveal delayMs={90}>
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Resorts</CardTitle>
                <CardDescription>{resorts.length} properties</CardDescription>
                <Button asChild className="mt-2 w-fit">
                  <Link href="/admin/resorts">Manage resorts</Link>
                </Button>
              </CardHeader>
            </Card>
          </Reveal>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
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
