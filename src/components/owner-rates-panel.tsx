"use client";

import { useState, useTransition } from "react";
import {
  actionCreateRate as ownerCreateRate,
  actionDeactivateRate as ownerDeactivateRate,
} from "@/app/owner-console-actions";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatPhp } from "@/lib/money";
import { unitTypeLabel } from "@/lib/rate-labels";
import type { RateItem, RateKind, RateUnitType } from "@/lib/types";
import { toast } from "sonner";

type ActionResult = { ok: true } | { ok: false; error: string };

export function OwnerRatesPanel({
  rates,
  resortId,
  onCreate,
  onDeactivate,
}: {
  rates: RateItem[];
  resortId?: string;
  onCreate?: (formData: FormData) => Promise<ActionResult>;
  onDeactivate?: (rateId: string) => Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<RateKind>("stay");
  const [unitType, setUnitType] = useState<RateUnitType>("villa");
  const [extraPaxMax, setExtraPaxMax] = useState(0);
  const [extraBedAddonId, setExtraBedAddonId] = useState("");

  const createRate = onCreate ?? ownerCreateRate;
  const deactivateRate =
    onDeactivate ??
    (async (rateId: string) => ownerDeactivateRate(rateId));

  const stays = rates.filter((r) => r.kind !== "addon");
  const addons = rates.filter((r) => r.kind === "addon");
  const activeAddons = addons.filter((a) => a.active);

  return (
    <div className="flex flex-col gap-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add to rates</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              fd.set("kind", kind);
              fd.set("unitType", kind === "addon" ? "" : unitType);
              if (kind === "stay") {
                fd.set("extraPaxMax", String(extraPaxMax));
                fd.set("extraBedAddonId", extraBedAddonId);
              }
              setError(null);
              startTransition(async () => {
                if (resortId) fd.set("resortId", resortId);
                const result = await createRate(fd);
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                toast.success(kind === "addon" ? "Add-on saved" : "Stay saved");
                e.currentTarget.reset();
                setKind("stay");
                setUnitType("villa");
                setExtraPaxMax(0);
                setExtraBedAddonId("");
              });
            }}
          >
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="kind">Type</FieldLabel>
                <Select
                  value={kind}
                  onValueChange={(v) => {
                    if (v === "stay" || v === "addon") setKind(v);
                  }}
                >
                  <SelectTrigger id="kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="stay">Room or villa</SelectItem>
                      <SelectItem value="addon">Add-on</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              {kind === "stay" ? (
                <Field>
                  <FieldLabel htmlFor="unitType">Villa or room</FieldLabel>
                  <Select
                    value={unitType || "villa"}
                    onValueChange={(v) => {
                      if (v === "villa" || v === "room" || v === "other") {
                        setUnitType(v);
                      }
                    }}
                  >
                    <SelectTrigger id="unitType" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="villa">Villa</SelectItem>
                        <SelectItem value="room">Room</SelectItem>
                        <SelectItem value="other">Other stay</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              ) : null}
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input
                  id="name"
                  name="name"
                  required
                  placeholder={
                    kind === "addon" ? "Extra mattress" : "Garden villa"
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="capacity">
                  {kind === "addon" ? "Max quantity" : "Pax capacity"}
                </FieldLabel>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  defaultValue={kind === "addon" ? 3 : 12}
                  required
                />
              </Field>
              {kind === "stay" ? (
                <>
                  <Field>
                    <FieldLabel htmlFor="unitsCount">Similar units</FieldLabel>
                    <Input
                      id="unitsCount"
                      name="unitsCount"
                      type="number"
                      min={1}
                      step={1}
                      defaultValue={1}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="extraPaxMax">
                      Extra pax (with extra bed)
                    </FieldLabel>
                    <Input
                      id="extraPaxMax"
                      name="extraPaxMax"
                      type="number"
                      min={0}
                      step={1}
                      value={extraPaxMax}
                      onChange={(e) =>
                        setExtraPaxMax(Math.max(0, Number(e.target.value) || 0))
                      }
                    />
                  </Field>
                  {extraPaxMax > 0 ? (
                    <>
                      <Field>
                        <FieldLabel htmlFor="extraPaxFeePesos">
                          Extra pax fee ₱ / night
                        </FieldLabel>
                        <Input
                          id="extraPaxFeePesos"
                          name="extraPaxFeePesos"
                          type="number"
                          min={0}
                          defaultValue={0}
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="extraBedAddonId">
                          Required extra-bed add-on
                        </FieldLabel>
                        {activeAddons.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            Add an Extra mattress (or similar) add-on first,
                            then set extra pax on this stay.
                          </p>
                        ) : (
                          <Select
                            value={extraBedAddonId || undefined}
                            onValueChange={(v) => setExtraBedAddonId(v ?? "")}
                          >
                            <SelectTrigger
                              id="extraBedAddonId"
                              className="w-full"
                            >
                              <SelectValue placeholder="Choose add-on" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {activeAddons.map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.name}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        )}
                      </Field>
                    </>
                  ) : null}
                  <Field>
                    <FieldLabel htmlFor="areaSqm">Floor area (sq m)</FieldLabel>
                    <Input
                      id="areaSqm"
                      name="areaSqm"
                      type="number"
                      min={0}
                      step={1}
                      defaultValue={180}
                      placeholder="180"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="weekdayPesos">Weekday ₱</FieldLabel>
                    <Input
                      id="weekdayPesos"
                      name="weekdayPesos"
                      type="number"
                      min={0}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="weekendPesos">Weekend ₱</FieldLabel>
                    <Input
                      id="weekendPesos"
                      name="weekendPesos"
                      type="number"
                      min={0}
                      required
                    />
                  </Field>
                </>
              ) : (
                <Field>
                  <FieldLabel htmlFor="weekdayPesos">Price ₱</FieldLabel>
                  <Input
                    id="weekdayPesos"
                    name="weekdayPesos"
                    type="number"
                    min={0}
                    required
                  />
                </Field>
              )}
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Textarea
                  id="description"
                  name="description"
                  rows={4}
                  placeholder={
                    kind === "addon"
                      ? "Optional notes, one detail per line"
                      : "Private pool\nGrill-ready yard\nWhole kitchen"
                  }
                />
              </Field>
            </FieldGroup>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : kind === "addon" ? "Add add-on" : "Add stay"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <RateTable
        title="Rooms and villas"
        empty="No stays yet."
        rows={stays}
        pending={pending}
        onDeactivate={(id) => {
          startTransition(async () => {
            await deactivateRate(id);
            toast.success("Stay turned off");
          });
        }}
      />

      <RateTable
        title="Add-ons"
        empty="No add-ons yet."
        rows={addons}
        pending={pending}
        addon
        onDeactivate={(id) => {
          startTransition(async () => {
            await deactivateRate(id);
            toast.success("Add-on turned off");
          });
        }}
      />
    </div>
  );
}

function RateTable({
  title,
  empty,
  rows,
  pending,
  addon,
  onDeactivate,
}: {
  title: string;
  empty: string;
  rows: RateItem[];
  pending: boolean;
  addon?: boolean;
  onDeactivate: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="border-b px-4 py-3">
        <h2 className="font-heading text-xl">{title}</h2>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            {!addon ? <TableHead>Villa or Room</TableHead> : null}
            <TableHead>{addon ? "Max qty" : "Pax"}</TableHead>
            {!addon ? <TableHead>Units</TableHead> : null}
            {!addon ? <TableHead>Extra pax</TableHead> : null}
            {!addon ? <TableHead>Sq m</TableHead> : null}
            <TableHead>{addon ? "Price" : "Weekday"}</TableHead>
            {!addon ? <TableHead>Weekend</TableHead> : null}
            <TableHead>Status</TableHead>
            <TableHead className="text-right"> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={addon ? 5 : 10}
                className="h-24 text-center text-muted-foreground"
              >
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <p className="font-medium">{r.name}</p>
                  {r.description ? (
                    <p className="whitespace-pre-line text-xs text-muted-foreground">
                      {r.description}
                    </p>
                  ) : null}
                </TableCell>
                {!addon ? (
                  <TableCell>{unitTypeLabel(r.unit_type)}</TableCell>
                ) : null}
                <TableCell>{r.capacity}</TableCell>
                {!addon ? <TableCell>{r.units_count}</TableCell> : null}
                {!addon ? (
                  <TableCell>
                    {r.extra_pax_max > 0 ? `+${r.extra_pax_max}` : "—"}
                  </TableCell>
                ) : null}
                {!addon ? (
                  <TableCell>{r.area_sqm > 0 ? r.area_sqm : "—"}</TableCell>
                ) : null}
                <TableCell>{formatPhp(r.weekday_rate_centavos)}</TableCell>
                {!addon ? (
                  <TableCell>{formatPhp(r.weekend_rate_centavos)}</TableCell>
                ) : null}
                <TableCell>
                  <Badge variant={r.active ? "secondary" : "outline"}>
                    {r.active ? "On" : "Off"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {r.active ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => onDeactivate(r.id)}
                    >
                      Turn off
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
