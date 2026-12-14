"use client";

import {
  actionAdminDeleteMedia,
  actionAdminUploadMedia,
} from "@/app/admin-actions";
import { OwnerMediaPanel } from "@/components/owner-media-panel";
import type { MediaAsset, RateItem } from "@/lib/types";

export function AdminMediaEditor({
  assets,
  stays,
  resortId,
}: {
  assets: MediaAsset[];
  stays: RateItem[];
  resortId: string;
}) {
  return (
    <OwnerMediaPanel
      assets={assets}
      stays={stays}
      resortId={resortId}
      onUpload={actionAdminUploadMedia}
      onDelete={(mediaId) => actionAdminDeleteMedia(mediaId, resortId)}
    />
  );
}
