export const instant = false;

import { connection } from "next/server";
import { LandingPhotoPreview } from "@/components/landing-photo-preview";
import { OwnerMediaPanel } from "@/components/owner-media-panel";
import { OwnerNav } from "@/components/owner-nav";
import { Reveal } from "@/components/reveal";
import { requireRole } from "@/lib/auth";
import { listMediaAssets } from "@/lib/media";
import { listActiveStays } from "@/lib/rates";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerMediaPage() {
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
  const [assets, stays] = await Promise.all([
    listMediaAssets(resort.id),
    listActiveStays(resort.id),
  ]);
  const galleryAssets = assets.filter(
    (a) => a.section !== "bir_seal" && a.section !== "payment_qr",
  );

  return (
    <div className="min-h-full bg-umay-mist">
      <OwnerNav current="/owner/media" resortName={resort.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Reveal>
          <h1 className="font-heading text-4xl text-umay-lagoon-deep">
            Photos
          </h1>
          <p className="mt-2 text-umay-ink/70">
            Upload several photos per room or villa. Guests get a carousel on
            your public page and while choosing a stay.
          </p>
        </Reveal>

        <div className="mt-8">
          <LandingPhotoPreview
            resortName={resort.name}
            tagline={resort.tagline}
            heroUrl={resort.hero_image_url}
            assets={galleryAssets}
          />
        </div>

        <div className="mt-10">
          <OwnerMediaPanel assets={galleryAssets} stays={stays} />
        </div>
      </main>
    </div>
  );
}
