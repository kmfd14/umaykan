"use client";

import { actionOwnerUpdateSiteContent } from "@/app/owner-console-actions";
import { EditSiteContentForm } from "@/components/edit-site-content-form";
import type { Resort } from "@/lib/types";

export function OwnerSiteContentEditor({ resort }: { resort: Resort }) {
  return (
    <EditSiteContentForm
      resort={resort}
      onSave={actionOwnerUpdateSiteContent}
    />
  );
}
