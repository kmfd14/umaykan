"use client";

import { useState, useTransition } from "react";
import { actionUpdateResort } from "@/app/admin-actions";
import { PsgcAddressFields } from "@/components/psgc-address-fields";
import { SearchableSelect } from "@/components/searchable-select";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { Resort, User } from "@/lib/types";
import { toast } from "sonner";

export function EditResortPropertyForm({
  resort,
  owners,
}: {
  resort: Resort;
  owners: User[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ownerUserId, setOwnerUserId] = useState(resort.owner_user_id ?? "");
  const [active, setActive] = useState(resort.active);

  return (
    <form
      className="flex flex-col gap-5 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("resortId", resort.id);
        fd.set("ownerUserId", ownerUserId);
        fd.set("active", active ? "1" : "0");
        setError(null);
        startTransition(async () => {
          const result = await actionUpdateResort(fd);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          toast.success("Property saved");
        });
      }}
    >
      <h2 className="font-heading text-xl">Property</h2>
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel>Owner</FieldLabel>
          <SearchableSelect
            options={owners.map((o) => ({
              value: o.id,
              label: `${o.name} (${o.email})`,
            }))}
            value={ownerUserId}
            onChange={setOwnerUserId}
            placeholder="Search owner"
            emptyLabel="No owners match"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="name">Resort name</FieldLabel>
          <Input
            id="name"
            name="name"
            required
            defaultValue={resort.name}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="slug">Slug</FieldLabel>
          <Input
            id="slug"
            name="slug"
            required
            defaultValue={resort.slug ?? ""}
            className="font-mono"
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
          <Input
            id="tagline"
            name="tagline"
            defaultValue={resort.tagline}
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="description">About</FieldLabel>
          <Textarea
            id="description"
            name="description"
            rows={4}
            defaultValue={resort.description}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="facebook_url">Facebook URL</FieldLabel>
          <Input
            id="facebook_url"
            name="facebook_url"
            defaultValue={resort.facebook_url}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="contact_phone">Contact phone</FieldLabel>
          <Input
            id="contact_phone"
            name="contact_phone"
            defaultValue={resort.contact_phone}
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel>Status</FieldLabel>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Active on the platform
          </label>
        </Field>
      </FieldGroup>

      <div>
        <p className="mb-3 font-heading text-lg">Location</p>
        <PsgcAddressFields
          defaults={{
            region_code: resort.region_code,
            province_code: resort.province_code,
            city_code: resort.city_code,
            barangay_code: resort.barangay_code,
            street_address: resort.street_address,
          }}
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="sm" disabled={pending || !ownerUserId}>
        {pending ? <Spinner className="mr-2" /> : null}
        Save property
      </Button>
    </form>
  );
}
