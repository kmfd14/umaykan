"use client";

import {
  actionAdminCreateRate,
  actionAdminDeactivateRate,
} from "@/app/admin-actions";
import { OwnerRatesPanel } from "@/components/owner-rates-panel";
import type { RateItem } from "@/lib/types";

export function AdminRatesEditor({
  rates,
  resortId,
}: {
  rates: RateItem[];
  resortId: string;
}) {
  return (
    <OwnerRatesPanel
      rates={rates}
      resortId={resortId}
      onCreate={actionAdminCreateRate}
      onDeactivate={(rateId) => actionAdminDeactivateRate(rateId, resortId)}
    />
  );
}
