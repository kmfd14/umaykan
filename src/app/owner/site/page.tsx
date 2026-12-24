export const instant = false;

import { connection } from "next/server";
import { OwnerNav } from "@/components/owner-nav";
import { OwnerSiteContentEditor } from "@/components/owner-site-content-editor";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { getResortForOwner, withoutClientSecrets } from "@/lib/resorts";

export default async function OwnerSitePage() {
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

  return (
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/site" resortName={resort.name} />
      <main className="landing-band mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <h1 className="type-title">Public Page</h1>
        </Reveal>
        <div className="mt-8">
          <OwnerSiteContentEditor resort={withoutClientSecrets(resort)} />
        </div>
      </main>
    </div>
  );
}
