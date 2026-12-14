"use client";

import {
  actionAdminBindMediaToRate,
  actionAdminCreateRate,
  actionAdminHardDeleteRate,
  actionAdminRestoreRate,
  actionAdminSetRateActive,
  actionAdminSoftDeleteRate,
  actionAdminUpdateRate,
  actionAdminUploadMedia,
} from "@/app/admin-actions";
import { OwnerRatesPanel } from "@/components/owner-rates-panel";
import type { MediaAsset, RateItem } from "@/lib/types";

export function AdminRatesEditor({
  rates,
  media,
  resortId,
}: {
  rates: RateItem[];
  media: MediaAsset[];
  resortId: string;
}) {
  return (
    <OwnerRatesPanel
      rates={rates}
      media={media}
      resortId={resortId}
      canHardDelete
      onCreate={actionAdminCreateRate}
      onUpdate={actionAdminUpdateRate}
      onSetActive={(rateId, active) =>
        actionAdminSetRateActive(rateId, resortId, active)
      }
      onSoftDelete={(rateId) => actionAdminSoftDeleteRate(rateId, resortId)}
      onRestore={(rateId) => actionAdminRestoreRate(rateId, resortId)}
      onHardDelete={(rateId, password) =>
        actionAdminHardDeleteRate(rateId, resortId, password)
      }
      onBindMedia={(mediaId, rateItemId) =>
        actionAdminBindMediaToRate(mediaId, resortId, rateItemId)
      }
      onUploadMedia={actionAdminUploadMedia}
    />
  );
}
