"use client";

import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type RefObject,
  type TransitionStartFunction,
} from "react";
import {
  actionBindMediaToRate as ownerBindMedia,
  actionCreateRate as ownerCreateRate,
  actionSetRateActive as ownerSetRateActive,
  actionSoftDeleteRate as ownerSoftDeleteRate,
  actionUpdateRate as ownerUpdateRate,
  actionUploadMedia as ownerUploadMedia,
} from "@/app/owner-console-actions";
import { MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { centavosToPesos, formatPhp } from "@/lib/money";
import { unitTypeLabel } from "@/lib/rate-labels";
import type {
  MediaAsset,
  RateItem,
  RateKind,
  RateUnitType,
} from "@/lib/types";
import { toast } from "sonner";

type ActionResult = { ok: true } | { ok: false; error: string };

type FormMode = "hidden" | "create" | "edit";

const LINKABLE_SECTIONS = new Set(["hero", "room", "facility", "other"]);

export function OwnerRatesPanel({
  rates,
  media = [],
  resortId,
  canHardDelete = false,
  onCreate,
  onUpdate,
  onSetActive,
  onSoftDelete,
  onRestore,
  onHardDelete,
  onBindMedia,
  onUploadMedia,
}: {
  rates: RateItem[];
  media?: MediaAsset[];
  resortId?: string;
  canHardDelete?: boolean;
  onCreate?: (formData: FormData) => Promise<ActionResult>;
  onUpdate?: (formData: FormData) => Promise<ActionResult>;
  onSetActive?: (rateId: string, active: boolean) => Promise<ActionResult>;
  onSoftDelete?: (rateId: string) => Promise<ActionResult>;
  onRestore?: (rateId: string) => Promise<ActionResult>;
  onHardDelete?: (
    rateId: string,
    password: string,
  ) => Promise<ActionResult>;
  onBindMedia?: (
    mediaId: string,
    rateItemId: string | null,
  ) => Promise<ActionResult>;
  onUploadMedia?: (formData: FormData) => Promise<ActionResult>;
}) {
  const createRate = onCreate ?? ownerCreateRate;
  const updateRate = onUpdate ?? ownerUpdateRate;
  const setActive =
    onSetActive ??
    ((rateId: string, active: boolean) => ownerSetRateActive(rateId, active));
  const softDelete =
    onSoftDelete ?? ((rateId: string) => ownerSoftDeleteRate(rateId));
  const bindMedia =
    onBindMedia ??
    ((mediaId: string, rateItemId: string | null) =>
      ownerBindMedia(mediaId, rateItemId));
  const uploadMedia = onUploadMedia ?? ownerUploadMedia;

  const liveRates = useMemo(
    () => rates.filter((r) => !r.deleted_at),
    [rates],
  );
  const deletedRates = useMemo(
    () => rates.filter((r) => Boolean(r.deleted_at)),
    [rates],
  );
  const stays = liveRates.filter((r) => r.kind !== "addon");
  const addons = liveRates.filter((r) => r.kind === "addon");
  const activeAddons = addons.filter((a) => a.active);
  const linkableMedia = useMemo(
    () => media.filter((m) => LINKABLE_SECTIONS.has(m.section)),
    [media],
  );

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode>(() =>
    stays.length === 0 ? "create" : "hidden",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<RateKind>("stay");
  const [unitType, setUnitType] = useState<RateUnitType>("villa");
  const [extraPaxMax, setExtraPaxMax] = useState(0);
  const [extraBedAddonId, setExtraBedAddonId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capacity, setCapacity] = useState(12);
  const [unitsCount, setUnitsCount] = useState(1);
  const [areaSqm, setAreaSqm] = useState(180);
  const [weekdayPesos, setWeekdayPesos] = useState("");
  const [weekendPesos, setWeekendPesos] = useState("");
  const [extraPaxFeePesos, setExtraPaxFeePesos] = useState("0");
  const [hardDeleteId, setHardDeleteId] = useState<string | null>(null);
  const [hardDeletePassword, setHardDeletePassword] = useState("");
  const photoFileRef = useRef<HTMLInputElement>(null);

  const editingRate = editingId
    ? liveRates.find((r) => r.id === editingId) ?? null
    : null;

  const resetEmptyForm = (nextKind: RateKind) => {
    setKind(nextKind);
    setUnitType("villa");
    setExtraPaxMax(0);
    setExtraBedAddonId("");
    setName("");
    setDescription("");
    setCapacity(nextKind === "addon" ? 3 : 12);
    setUnitsCount(1);
    setAreaSqm(180);
    setWeekdayPesos("");
    setWeekendPesos("");
    setExtraPaxFeePesos("0");
    setEditingId(null);
    setError(null);
  };

  const openCreate = (nextKind: RateKind) => {
    resetEmptyForm(nextKind);
    setFormMode("create");
  };

  const openEdit = (rate: RateItem) => {
    setFormMode("edit");
    setEditingId(rate.id);
    setKind(rate.kind);
    setUnitType(rate.unit_type || "villa");
    setExtraPaxMax(rate.extra_pax_max);
    setExtraBedAddonId(rate.extra_bed_addon_id ?? "");
    setName(rate.name);
    setDescription(rate.description);
    setCapacity(rate.capacity);
    setUnitsCount(rate.units_count);
    setAreaSqm(rate.area_sqm);
    setWeekdayPesos(String(centavosToPesos(rate.weekday_rate_centavos)));
    setWeekendPesos(String(centavosToPesos(rate.weekend_rate_centavos)));
    setExtraPaxFeePesos(String(centavosToPesos(rate.extra_pax_fee_centavos)));
    setError(null);
  };

  const closeForm = () => {
    setFormMode(stays.length === 0 ? "create" : "hidden");
    setEditingId(null);
    setError(null);
  };

  const formTitle =
    formMode === "edit"
      ? kind === "addon"
        ? "Edit Add-on"
        : "Edit Stay"
      : kind === "addon"
        ? "Add Add-on"
        : "Add Stay";

  return (
    <div className="flex flex-col gap-8">
      {formMode !== "hidden" ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle className="text-base">{formTitle}</CardTitle>
            {stays.length > 0 || formMode === "edit" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={closeForm}
              >
                Cancel
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData();
                fd.set("kind", kind);
                fd.set("name", name);
                fd.set("description", description);
                fd.set("capacity", String(capacity));
                fd.set("weekdayPesos", weekdayPesos);
                if (kind === "stay") {
                  fd.set("unitType", unitType);
                  fd.set("unitsCount", String(unitsCount));
                  fd.set("areaSqm", String(areaSqm));
                  fd.set("weekendPesos", weekendPesos);
                  fd.set("extraPaxMax", String(extraPaxMax));
                  fd.set("extraPaxFeePesos", extraPaxFeePesos);
                  fd.set("extraBedAddonId", extraBedAddonId);
                } else {
                  fd.set("unitType", "");
                }
                if (resortId) fd.set("resortId", resortId);
                if (formMode === "edit" && editingId) {
                  fd.set("rateId", editingId);
                }
                setError(null);
                startTransition(async () => {
                  const result =
                    formMode === "edit"
                      ? await updateRate(fd)
                      : await createRate(fd);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  toast.success(
                    formMode === "edit"
                      ? kind === "addon"
                        ? "Add-on updated"
                        : "Stay updated"
                      : kind === "addon"
                        ? "Add-on saved"
                        : "Stay saved",
                  );
                  if (formMode === "create" && kind === "stay") {
                    setFormMode("hidden");
                    resetEmptyForm("stay");
                  } else if (formMode === "edit") {
                    setFormMode("hidden");
                    setEditingId(null);
                  } else {
                    resetEmptyForm(kind);
                  }
                });
              }}
            >
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                {formMode === "create" ? (
                  <Field>
                    <FieldLabel htmlFor="kind">Type</FieldLabel>
                    <Select
                      value={kind}
                      onValueChange={(v) => {
                        if (v === "stay" || v === "addon") {
                          resetEmptyForm(v);
                          setFormMode("create");
                        }
                      }}
                    >
                      <SelectTrigger id="kind" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                      <SelectItem value="stay">Room or Villa</SelectItem>
                      <SelectItem value="addon">Add-on</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                ) : (
                  <Field>
                    <FieldLabel>Type</FieldLabel>
                    <p className="text-sm text-muted-foreground">
                      {kind === "addon" ? "Add-on" : "Room or Villa"}
                    </p>
                  </Field>
                )}
                {kind === "stay" ? (
                  <Field>
                    <FieldLabel htmlFor="unitType">Villa or Room</FieldLabel>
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
                          <SelectItem value="other">Other Stay</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                ) : null}
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="name">Name</FieldLabel>
                  <Input
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      kind === "addon" ? "Extra Mattress" : "Garden Villa"
                    }
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="capacity">
                    {kind === "addon" ? "Max Quantity" : "Pax Capacity"}
                  </FieldLabel>
                  <Input
                    id="capacity"
                    type="number"
                    min={1}
                    required
                    value={capacity}
                    onChange={(e) =>
                      setCapacity(Math.max(1, Number(e.target.value) || 1))
                    }
                  />
                </Field>
                {kind === "stay" ? (
                  <>
                    <Field>
                      <FieldLabel htmlFor="unitsCount">Similar Units</FieldLabel>
                      <Input
                        id="unitsCount"
                        type="number"
                        min={1}
                        step={1}
                        required
                        value={unitsCount}
                        onChange={(e) =>
                          setUnitsCount(
                            Math.max(1, Number(e.target.value) || 1),
                          )
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="extraPaxMax">
                        Extra Pax (With Extra Bed)
                      </FieldLabel>
                      <Input
                        id="extraPaxMax"
                        type="number"
                        min={0}
                        step={1}
                        value={extraPaxMax}
                        onChange={(e) =>
                          setExtraPaxMax(
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                      />
                    </Field>
                    {extraPaxMax > 0 ? (
                      <>
                        <Field>
                          <FieldLabel htmlFor="extraPaxFeePesos">
                            Extra Pax Fee ₱ / Night
                          </FieldLabel>
                          <Input
                            id="extraPaxFeePesos"
                            type="number"
                            min={0}
                            required
                            value={extraPaxFeePesos}
                            onChange={(e) =>
                              setExtraPaxFeePesos(e.target.value)
                            }
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="extraBedAddonId">
                            Required Extra-Bed Add-on
                          </FieldLabel>
                          {activeAddons.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              Add an Extra Mattress (or similar) add-on first,
                              then set Extra Pax on this stay.
                            </p>
                          ) : (
                            <Select
                              value={extraBedAddonId || undefined}
                              onValueChange={(v) =>
                                setExtraBedAddonId(v ?? "")
                              }
                            >
                              <SelectTrigger
                                id="extraBedAddonId"
                                className="w-full"
                              >
                                <SelectValue placeholder="Choose Add-on" />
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
                      <FieldLabel htmlFor="areaSqm">Floor Area (Sq M)</FieldLabel>
                      <Input
                        id="areaSqm"
                        type="number"
                        min={0}
                        step={1}
                        value={areaSqm}
                        onChange={(e) =>
                          setAreaSqm(Math.max(0, Number(e.target.value) || 0))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="weekdayPesos">Weekday ₱</FieldLabel>
                      <Input
                        id="weekdayPesos"
                        type="number"
                        min={0}
                        required
                        value={weekdayPesos}
                        onChange={(e) => setWeekdayPesos(e.target.value)}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="weekendPesos">Weekend ₱</FieldLabel>
                      <Input
                        id="weekendPesos"
                        type="number"
                        min={0}
                        required
                        value={weekendPesos}
                        onChange={(e) => setWeekendPesos(e.target.value)}
                      />
                    </Field>
                  </>
                ) : (
                  <Field>
                    <FieldLabel htmlFor="weekdayPesos">Price ₱</FieldLabel>
                    <Input
                      id="weekdayPesos"
                      type="number"
                      min={0}
                      required
                      value={weekdayPesos}
                      onChange={(e) => setWeekdayPesos(e.target.value)}
                    />
                  </Field>
                )}
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="description">Description</FieldLabel>
                  <Textarea
                    id="description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      kind === "addon"
                        ? "Optional notes, one detail per line"
                        : "Private pool\nGrill-ready yard\nWhole kitchen"
                    }
                  />
                </Field>
              </FieldGroup>

              {formMode === "edit" &&
              editingRate &&
              editingRate.kind === "stay" ? (
                <RatePhotoBinder
                  rateId={editingRate.id}
                  resortId={resortId}
                  media={linkableMedia}
                  pending={pending}
                  startTransition={startTransition}
                  bindMedia={bindMedia}
                  uploadMedia={uploadMedia}
                  photoFileRef={photoFileRef}
                />
              ) : null}

              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <Button type="submit" size="sm" disabled={pending}>
                {pending
                  ? "Saving…"
                  : formMode === "edit"
                    ? "Save Changes"
                    : kind === "addon"
                      ? "Add Add-on"
                      : "Add Stay"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <RateTable
        title="Rooms and Villas"
        empty="No stays yet."
        rows={stays}
        pending={pending}
        addLabel="Add Stay"
        onAdd={() => openCreate("stay")}
        onEdit={openEdit}
        onSetActive={(id, active) => {
          startTransition(async () => {
            const result = await setActive(id, active);
            if (!result.ok) toast.error(result.error);
            else toast.success(active ? "Stay activated" : "Stay inactive");
          });
        }}
        onSoftDelete={(id) => {
          startTransition(async () => {
            const result = await softDelete(id);
            if (!result.ok) toast.error(result.error);
            else {
              toast.success("Stay removed");
              if (editingId === id) closeForm();
            }
          });
        }}
      />

      <RateTable
        title="Add-ons"
        empty="No add-ons yet."
        rows={addons}
        pending={pending}
        addon
        addLabel="Add Add-on"
        onAdd={() => openCreate("addon")}
        onEdit={openEdit}
        onSetActive={(id, active) => {
          startTransition(async () => {
            const result = await setActive(id, active);
            if (!result.ok) toast.error(result.error);
            else
              toast.success(active ? "Add-on activated" : "Add-on inactive");
          });
        }}
        onSoftDelete={(id) => {
          startTransition(async () => {
            const result = await softDelete(id);
            if (!result.ok) toast.error(result.error);
            else {
              toast.success("Add-on removed");
              if (editingId === id) closeForm();
            }
          });
        }}
      />

      {canHardDelete && deletedRates.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-destructive/30 bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="font-heading text-xl">Removed Rates</h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right"> </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deletedRates.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium capitalize">{r.name}</TableCell>
                  <TableCell>
                    {r.kind === "addon" ? "Add-on" : unitTypeLabel(r.unit_type)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {onRestore ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => {
                            startTransition(async () => {
                              const result = await onRestore(r.id);
                              if (!result.ok) toast.error(result.error);
                              else toast.success("Rate restored");
                            });
                          }}
                        >
                          Restore
                        </Button>
                      ) : null}
                      {onHardDelete ? (
                        hardDeleteId === r.id ? (
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Input
                              type="password"
                              autoComplete="current-password"
                              placeholder="Admin Password"
                              className="w-40"
                              value={hardDeletePassword}
                              onChange={(e) =>
                                setHardDeletePassword(e.target.value)
                              }
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={pending || !hardDeletePassword}
                              onClick={() => {
                                startTransition(async () => {
                                  const result = await onHardDelete(
                                    r.id,
                                    hardDeletePassword,
                                  );
                                  if (!result.ok) {
                                    toast.error(result.error);
                                    return;
                                  }
                                  toast.success("Rate permanently deleted");
                                  setHardDeleteId(null);
                                  setHardDeletePassword("");
                                });
                              }}
                            >
                              Confirm Delete
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setHardDeleteId(null);
                                setHardDeletePassword("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={pending}
                            onClick={() => {
                              setHardDeleteId(r.id);
                              setHardDeletePassword("");
                            }}
                          >
                            Hard Delete
                          </Button>
                        )
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  );
}

function RatePhotoBinder({
  rateId,
  resortId,
  media,
  pending,
  startTransition,
  bindMedia,
  uploadMedia,
  photoFileRef,
}: {
  rateId: string;
  resortId?: string;
  media: MediaAsset[];
  pending: boolean;
  startTransition: TransitionStartFunction;
  bindMedia: (
    mediaId: string,
    rateItemId: string | null,
  ) => Promise<ActionResult>;
  uploadMedia: (formData: FormData) => Promise<ActionResult>;
  photoFileRef: RefObject<HTMLInputElement | null>;
}) {
  const linked = media.filter((m) => m.rate_item_id === rateId);
  const available = media.filter(
    (m) => !m.rate_item_id || m.rate_item_id === rateId,
  );

  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-4">
      <p className="font-heading text-lg">Photos for This Stay</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Link existing Photos library images or upload new ones. Uploads appear
        on the Photos page too.
      </p>

      {available.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {available.map((asset) => {
            const isLinked = asset.rate_item_id === rateId;
            return (
              <figure
                key={asset.id}
                className="overflow-hidden rounded-lg border border-border/60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${asset.id}`}
                  alt={asset.title || "Stay photo"}
                  className="aspect-video w-full object-cover"
                />
                <figcaption className="flex items-center justify-between gap-2 p-2">
                  <span className="truncate text-xs">
                    {asset.title || "Untitled"}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant={isLinked ? "secondary" : "outline"}
                    disabled={pending}
                    onClick={() => {
                      startTransition(async () => {
                        const result = await bindMedia(
                          asset.id,
                          isLinked ? null : rateId,
                        );
                        if (!result.ok) toast.error(result.error);
                        else
                          toast.success(
                            isLinked ? "Photo unlinked" : "Photo linked",
                          );
                      });
                    }}
                  >
                    {isLinked ? "Unlink" : "Link"}
                  </Button>
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          No library photos yet. Upload below or use the Photos page.
        </p>
      )}

      {linked.length > 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {linked.length} photo{linked.length === 1 ? "" : "s"} linked
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex min-w-[12rem] flex-1 flex-col gap-2">
          <FieldLabel htmlFor="rate-photo-file">Upload to This Stay</FieldLabel>
          <Input
            ref={photoFileRef}
            id="rate-photo-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </div>
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() => {
            const file = photoFileRef.current?.files?.[0];
            if (!file) {
              toast.error("Choose a photo");
              return;
            }
            startTransition(async () => {
              const fd = new FormData();
              fd.set("file", file);
              fd.set("section", "room");
              fd.set("title", file.name.replace(/\.[^.]+$/, ""));
              fd.set("caption", "");
              fd.set("rateItemId", rateId);
              if (resortId) fd.set("resortId", resortId);
              const result = await uploadMedia(fd);
              if (!result.ok) toast.error(result.error);
              else {
                toast.success("Photo uploaded and linked");
                if (photoFileRef.current) photoFileRef.current.value = "";
              }
            });
          }}
        >
          Upload
        </Button>
      </div>
    </div>
  );
}

function RateTable({
  title,
  empty,
  rows,
  pending,
  addon,
  addLabel,
  onAdd,
  onEdit,
  onSetActive,
  onSoftDelete,
}: {
  title: string;
  empty: string;
  rows: RateItem[];
  pending: boolean;
  addon?: boolean;
  addLabel: string;
  onAdd: () => void;
  onEdit: (rate: RateItem) => void;
  onSetActive: (id: string, active: boolean) => void;
  onSoftDelete: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <h2 className="font-heading text-xl">{title}</h2>
        <Button type="button" size="sm" variant="outline" onClick={onAdd}>
          {addLabel}
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            {!addon ? <TableHead>Villa or Room</TableHead> : null}
            <TableHead>{addon ? "Max Qty" : "Pax"}</TableHead>
            {!addon ? <TableHead>Units</TableHead> : null}
            {!addon ? <TableHead>Extra Pax</TableHead> : null}
            {!addon ? <TableHead>Sq M</TableHead> : null}
            <TableHead>{addon ? "Price" : "Weekday"}</TableHead>
            {!addon ? <TableHead>Weekend</TableHead> : null}
            <TableHead>Status</TableHead>
            <TableHead className="w-12 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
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
                  <p className="font-medium capitalize">{r.name}</p>
                  {r.description ? (
                    <p className="whitespace-pre-line text-xs text-muted-foreground">
                      {r.description}
                    </p>
                  ) : null}
                </TableCell>
                {!addon ? (
                  <TableCell className="capitalize">
                    {unitTypeLabel(r.unit_type)}
                  </TableCell>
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
                    {r.active ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="size-8 p-0"
                        disabled={pending}
                        aria-label="Actions"
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(r)}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onSetActive(r.id, !r.active)}
                      >
                        {r.active ? "Inactive" : "Activate"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => onSoftDelete(r.id)}
                      >
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
