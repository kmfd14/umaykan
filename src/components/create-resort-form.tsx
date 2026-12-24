"use client";

import { useState, useTransition } from "react";
import { actionCreateResort } from "@/app/admin-actions";
import { PsgcAddressFields } from "@/components/psgc-address-fields";
import { SearchableSelect } from "@/components/searchable-select";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { User } from "@/lib/types";
import { toast } from "sonner";

export function CreateResortForm({ owners }: { owners: User[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ownerUserId, setOwnerUserId] = useState(owners[0]?.id ?? "");

  return (
    <Card className="rounded-2xl">
      <CardHeader className="gap-2">
        <CardTitle className="font-heading text-2xl">Create resort</CardTitle>
        <CardDescription className="text-base">
          One owner can hold multiple resorts. Location uses the official PSGC
          address hierarchy.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            fd.set("ownerUserId", ownerUserId);
            setError(null);
            startTransition(async () => {
              const result = await actionCreateResort(fd);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              toast.success("Resort created. Default house terms are ready.");
              form.reset();
            });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Owner</FieldLabel>
              <SearchableSelect
                options={owners.map((o) => ({
                  value: o.id,
                  label: `${o.name} (${o.email})`,
                }))}
                value={ownerUserId}
                onChange={setOwnerUserId}
                placeholder="Search owner by name or email…"
                emptyLabel="No owners match"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="name">Resort name</FieldLabel>
              <Input
                id="name"
                name="name"
                required
                className="h-11 text-base md:text-base"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <Input
                id="slug"
                name="slug"
                placeholder="silong-private-pool"
                required
                className="h-11 font-mono text-base md:text-base"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
              <Input
                id="tagline"
                name="tagline"
                className="h-11 text-base md:text-base"
              />
            </Field>
          </FieldGroup>

          <div>
            <p className="mb-3 font-heading text-lg">Location (PSGC)</p>
            <PsgcAddressFields />
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button
            type="submit"
            size="lg"
            className="h-11 px-5 text-base"
            disabled={pending || !ownerUserId}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Create resort
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
