export const instant = false;

import { connection } from "next/server";
import { LandingPhotoPreview } from "@/components/landing-photo-preview";
import { OwnerMediaPanel } from "@/components/owner-media-panel";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { requireRole } from "@/lib/auth";
import { listMediaAssets } from "@/lib/media";
import { getResortForOwner } from "@/lib/resorts";

export default async function OwnerMediaPage() {
  await connection();
  const user = await requireRole(["owner"]);
  const resort = await getResortForOwner(user.id);
  if (!resort) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No resort linked</EmptyTitle>
          <EmptyDescription>
            Ask a platform admin to assign a property to this owner account.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const assets = await listMediaAssets(resort.id);
  const galleryAssets = assets.filter(
    (a) => a.section !== "bir_seal" && a.section !== "payment_qr",
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div>
        <h1 className="font-heading text-4xl text-accent-foreground">Photos</h1>
        <p className="mt-2 text-muted-foreground">
          Facility and room shots shown on your public page. Preview updates as
          you upload.
        </p>
      </div>
      <LandingPhotoPreview
        resortName={resort.name}
        tagline={resort.tagline}
        heroUrl={resort.hero_image_url}
        assets={galleryAssets}
      />
      <OwnerMediaPanel assets={galleryAssets} />
    </div>
  );
}
