"use client";

import { actionAdminUpdateSiteContent } from "@/app/admin-actions";
import { EditSiteContentForm } from "@/components/edit-site-content-form";
import type { Resort } from "@/lib/types";

export function AdminSiteContentEditor({ resort }: { resort: Resort }) {
  return (
    <EditSiteContentForm
      resort={resort}
      onSave={(payload) =>
        actionAdminUpdateSiteContent({ resortId: resort.id, ...payload })
      }
    />
  );
}
