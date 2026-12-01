"use client";

import { useState, useTransition } from "react";
import { actionCreateResort } from "@/app/admin-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { User } from "@/lib/types";
import { toast } from "sonner";

export function CreateResortForm({ owners }: { owners: User[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ownerUserId, setOwnerUserId] = useState(owners[0]?.id ?? "");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Create resort</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("ownerUserId", ownerUserId);
            setError(null);
            startTransition(async () => {
              const result = await actionCreateResort(fd);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              toast.success("Resort created");
              e.currentTarget.reset();
            });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Owner</FieldLabel>
              <Select value={ownerUserId} onValueChange={setOwnerUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select owner" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {owners.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name} ({o.email})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="name">Resort name</FieldLabel>
              <Input id="name" name="name" required />
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <Input
                id="slug"
                name="slug"
                placeholder="silong-private-pool"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="location_label">Location</FieldLabel>
              <Input id="location_label" name="location_label" />
            </Field>
            <Field>
              <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
              <Input id="tagline" name="tagline" />
            </Field>
          </FieldGroup>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={pending || !ownerUserId}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Create resort
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
