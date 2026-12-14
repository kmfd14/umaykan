"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { Resort, SiteAmenity, SiteFact } from "@/lib/types";
import { toast } from "sonner";

type SaveResult = { ok: true } | { ok: false; error: string };

export function EditSiteContentForm({
  resort,
  onSave,
}: {
  resort: Resort;
  onSave: (payload: {
    tagline: string;
    description: string;
    hero_support: string;
    about_extra: string;
    site_facts: SiteFact[];
    site_amenities: SiteAmenity[];
  }) => Promise<SaveResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [tagline, setTagline] = useState(resort.tagline);
  const [description, setDescription] = useState(resort.description);
  const [heroSupport, setHeroSupport] = useState(resort.hero_support);
  const [aboutExtra, setAboutExtra] = useState(resort.about_extra);
  const [facts, setFacts] = useState<SiteFact[]>(
    resort.site_facts.length > 0
      ? resort.site_facts
      : [{ label: "", detail: "" }],
  );
  const [amenities, setAmenities] = useState<SiteAmenity[]>(
    resort.site_amenities.length > 0
      ? resort.site_amenities
      : [{ title: "", body: "" }],
  );

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await onSave({
            tagline,
            description,
            hero_support: heroSupport,
            about_extra: aboutExtra,
            site_facts: facts,
            site_amenities: amenities,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          toast.success("Public page saved");
        });
      }}
    >
      <p className="text-sm text-muted-foreground">
        Edits the standard guest layout only. Custom page layouts are not
        available yet.
      </p>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
        <h2 className="font-heading text-xl">Hero and about</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="tagline">Tagline</FieldLabel>
            <Input
              id="tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </Field>
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="hero_support">Hero support line</FieldLabel>
            <Textarea
              id="hero_support"
              rows={2}
              value={heroSupport}
              onChange={(e) => setHeroSupport(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="description">About</FieldLabel>
            <Textarea
              id="description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="about_extra">About extra</FieldLabel>
            <Textarea
              id="about_extra"
              rows={5}
              value={aboutExtra}
              onChange={(e) => setAboutExtra(e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-xl">Good to know</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFacts((rows) => [...rows, { label: "", detail: "" }])}
          >
            Add Fact
          </Button>
        </div>
        <ul className="space-y-3">
          {facts.map((fact, index) => (
            <li
              key={`fact-${index}`}
              className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]"
            >
              <Input
                placeholder="Label"
                value={fact.label}
                onChange={(e) =>
                  setFacts((rows) =>
                    rows.map((row, i) =>
                      i === index ? { ...row, label: e.target.value } : row,
                    ),
                  )
                }
              />
              <Input
                placeholder="Detail"
                value={fact.detail}
                onChange={(e) =>
                  setFacts((rows) =>
                    rows.map((row, i) =>
                      i === index ? { ...row, detail: e.target.value } : row,
                    ),
                  )
                }
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setFacts((rows) => rows.filter((_, i) => i !== index))
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-xl">Inside and around</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setAmenities((rows) => [...rows, { title: "", body: "" }])
            }
          >
            Add Amenity
          </Button>
        </div>
        <ul className="space-y-4">
          {amenities.map((item, index) => (
            <li key={`amenity-${index}`} className="grid gap-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Title"
                  value={item.title}
                  onChange={(e) =>
                    setAmenities((rows) =>
                      rows.map((row, i) =>
                        i === index ? { ...row, title: e.target.value } : row,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setAmenities((rows) => rows.filter((_, i) => i !== index))
                  }
                >
                  Remove
                </Button>
              </div>
              <Textarea
                placeholder="Body"
                rows={2}
                value={item.body}
                onChange={(e) =>
                  setAmenities((rows) =>
                    rows.map((row, i) =>
                      i === index ? { ...row, body: e.target.value } : row,
                    ),
                  )
                }
              />
            </li>
          ))}
        </ul>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Spinner className="mr-2" /> : null}
        Save Public Page
      </Button>
    </form>
  );
}
