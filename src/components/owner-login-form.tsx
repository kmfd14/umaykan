"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { unlockOwner } from "@/app/owner-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function OwnerLoginForm() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4 rounded-xl bg-[color:var(--bahay-foam)] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await unlockOwner(secret);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.replace("/dashboard");
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="owner-secret">Owner access secret</Label>
        <Input
          id="owner-secret"
          type="password"
          autoComplete="current-password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          required
        />
      </div>
      {error ? (
        <p className="text-sm text-[color:var(--bahay-danger)]">{error}</p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Checking…" : "Open dashboard"}
      </Button>
    </form>
  );
}
