"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { lockOwner } from "@/app/owner-actions";

export function OwnerSignOut() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-md px-3 py-1.5 text-sm text-[color:var(--bahay-ink)]/60 hover:bg-[color:var(--bahay-sand)]/50"
      onClick={() => {
        startTransition(async () => {
          await lockOwner();
          router.replace("/owner/login");
          router.refresh();
        });
      }}
    >
      Sign out
    </button>
  );
}
