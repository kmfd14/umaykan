"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { actionSelectOwnerResort } from "@/app/owner-console-actions";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function OwnerResortSwitcher({
  resorts,
  currentId,
}: {
  resorts: { id: string; name: string }[];
  currentId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (resorts.length < 2) return null;

  return (
    <Select
      value={currentId}
      disabled={pending}
      onValueChange={(resortId) => {
        startTransition(async () => {
          await actionSelectOwnerResort(resortId);
          router.refresh();
        });
      }}
    >
      <SelectTrigger className="max-w-[14rem]" aria-label="Switch resort">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {resorts.map((resort) => (
            <SelectItem key={resort.id} value={resort.id}>
              {resort.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
