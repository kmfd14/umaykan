import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import { pesosToCentavos } from "@/lib/money";
import type { RateItem, RateKind, RateUnitType } from "@/lib/types";

export type RateItemInput = {
  name: string;
  description?: string;
  capacity: number;
  areaSqm?: number;
  unitsCount?: number;
  extraPaxMax?: number;
  extraPaxFeePesos?: number;
  extraBedAddonId?: string | null;
  weekdayPesos: number;
  weekendPesos: number;
  kind?: RateKind;
  unitType?: RateUnitType;
};

function mapRate(r: RateItem): RateItem {
  return {
    ...r,
    capacity: Number(r.capacity),
    area_sqm: Math.max(0, Number(r.area_sqm ?? 0)),
    units_count: Math.max(1, Number(r.units_count ?? 1)),
    extra_pax_max: Math.max(0, Number(r.extra_pax_max ?? 0)),
    extra_pax_fee_centavos: Math.max(0, Number(r.extra_pax_fee_centavos ?? 0)),
    extra_bed_addon_id: r.extra_bed_addon_id?.trim()
      ? r.extra_bed_addon_id
      : null,
    weekday_rate_centavos: Number(r.weekday_rate_centavos),
    weekend_rate_centavos: Number(r.weekend_rate_centavos),
    active: Boolean(r.active),
    sort_order: Number(r.sort_order),
    kind: (r.kind === "addon" ? "addon" : "stay") as RateKind,
    unit_type: (r.unit_type ?? "villa") as RateUnitType,
    deleted_at: r.deleted_at ?? null,
  };
}

async function normalizeStayFields(
  resortId: string,
  kind: RateKind,
  input: RateItemInput,
): Promise<{
  unitType: RateUnitType;
  weekday: number;
  weekend: number;
  areaSqm: number;
  unitsCount: number;
  extraPaxMax: number;
  extraPaxFee: number;
  extraBedAddonId: string | null;
}> {
  const unitType: RateUnitType =
    kind === "addon"
      ? ""
      : input.unitType === "room" || input.unitType === "other"
        ? input.unitType
        : "villa";
  const weekday = pesosToCentavos(input.weekdayPesos);
  const weekend =
    kind === "addon" ? weekday : pesosToCentavos(input.weekendPesos);
  const areaSqm =
    kind === "addon" ? 0 : Math.max(0, Math.round(Number(input.areaSqm ?? 0)));
  const unitsCount =
    kind === "addon" ? 1 : Math.max(1, Math.round(Number(input.unitsCount ?? 1)));
  const extraPaxMax =
    kind === "addon"
      ? 0
      : Math.max(0, Math.round(Number(input.extraPaxMax ?? 0)));
  const extraPaxFee =
    kind === "addon"
      ? 0
      : pesosToCentavos(Math.max(0, Number(input.extraPaxFeePesos ?? 0)));
  let extraBedAddonId: string | null = null;
  if (kind === "stay" && extraPaxMax > 0) {
    const addonId = String(input.extraBedAddonId ?? "").trim();
    if (!addonId) {
      throw Object.assign(
        new Error("Pick an extra-bed add-on when allowing extra guests"),
        { status: 400 },
      );
    }
    const addon = await getRateItem(addonId, resortId);
    if (!addon || addon.kind !== "addon" || !addon.active || addon.deleted_at) {
      throw Object.assign(new Error("Extra-bed add-on not found"), {
        status: 400,
      });
    }
    extraBedAddonId = addon.id;
  }
  return {
    unitType,
    weekday,
    weekend,
    areaSqm,
    unitsCount,
    extraPaxMax,
    extraPaxFee,
    extraBedAddonId,
  };
}

export async function listRateItems(
  resortId: string,
  options?: { includeDeleted?: boolean },
): Promise<RateItem[]> {
  const includeDeleted = Boolean(options?.includeDeleted);
  const rows = await sql<RateItem>(
    includeDeleted
      ? `select * from rate_items where resort_id = $1
         order by (deleted_at is null) desc, sort_order asc, name asc`
      : `select * from rate_items
         where resort_id = $1 and deleted_at is null
         order by sort_order asc, name asc`,
    [resortId],
  );
  return rows.map(mapRate);
}

export async function listActiveRateItems(resortId: string): Promise<RateItem[]> {
  return (await listRateItems(resortId)).filter((r) => r.active);
}

export async function listActiveStays(resortId: string): Promise<RateItem[]> {
  return (await listActiveRateItems(resortId)).filter((r) => r.kind === "stay");
}

export async function listActiveAddons(resortId: string): Promise<RateItem[]> {
  return (await listActiveRateItems(resortId)).filter((r) => r.kind === "addon");
}

export async function getRateItem(
  id: string,
  resortId: string,
): Promise<RateItem | null> {
  const rows = await sql<RateItem>(
    `select * from rate_items where id = $1 and resort_id = $2 limit 1`,
    [id, resortId],
  );
  return rows[0] ? mapRate(rows[0]) : null;
}

export async function createRateItem(
  input: RateItemInput & { resortId: string },
): Promise<RateItem> {
  if (!input.name.trim()) {
    throw new Error("Rate name is required");
  }
  if (!Number.isFinite(input.capacity) || input.capacity < 1) {
    throw new Error("Capacity must be at least 1 guest");
  }
  if (!(input.weekdayPesos > 0) || !(input.weekendPesos > 0)) {
    throw new Error("Weekday and weekend rates must be greater than 0");
  }
  const kind: RateKind = input.kind === "addon" ? "addon" : "stay";
  const fields = await normalizeStayFields(input.resortId, kind, input);
  const id = `rate_${nanoid(8)}`;
  await sql(
    `insert into rate_items (
      id, resort_id, name, description, capacity, area_sqm, units_count,
      extra_pax_max, extra_pax_fee_centavos, extra_bed_addon_id,
      weekday_rate_centavos, weekend_rate_centavos, active, sort_order,
      kind, unit_type, deleted_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,$14,$15,null)`,
    [
      id,
      input.resortId,
      input.name.trim(),
      input.description?.trim() ?? "",
      Math.max(1, Math.round(input.capacity)),
      fields.areaSqm,
      fields.unitsCount,
      fields.extraPaxMax,
      fields.extraPaxFee,
      fields.extraBedAddonId,
      fields.weekday,
      fields.weekend,
      Date.now() % 1000,
      kind,
      fields.unitType,
    ],
  );
  const rows = await sql<RateItem>(`select * from rate_items where id = $1`, [id]);
  return mapRate(rows[0]!);
}

export async function updateRateItem(
  id: string,
  resortId: string,
  input: RateItemInput,
): Promise<RateItem> {
  const existing = await getRateItem(id, resortId);
  if (!existing || existing.deleted_at) {
    throw Object.assign(new Error("Rate not found"), { status: 404 });
  }
  const kind = existing.kind;
  const fields = await normalizeStayFields(resortId, kind, {
    ...input,
    kind,
  });
  await sql(
    `update rate_items set
      name = $3,
      description = $4,
      capacity = $5,
      area_sqm = $6,
      units_count = $7,
      extra_pax_max = $8,
      extra_pax_fee_centavos = $9,
      extra_bed_addon_id = $10,
      weekday_rate_centavos = $11,
      weekend_rate_centavos = $12,
      unit_type = $13
     where id = $1 and resort_id = $2 and deleted_at is null`,
    [
      id,
      resortId,
      input.name.trim(),
      input.description?.trim() ?? "",
      Math.max(1, input.capacity),
      fields.areaSqm,
      fields.unitsCount,
      fields.extraPaxMax,
      fields.extraPaxFee,
      fields.extraBedAddonId,
      fields.weekday,
      fields.weekend,
      fields.unitType,
    ],
  );
  const updated = await getRateItem(id, resortId);
  if (!updated) throw new Error("Rate not found after update");
  return updated;
}

export async function setRateItemActive(
  id: string,
  resortId: string,
  active: boolean,
): Promise<void> {
  await sql(
    `update rate_items set active = $3
     where id = $1 and resort_id = $2 and deleted_at is null`,
    [id, resortId, active],
  );
}

/** @deprecated Prefer setRateItemActive(id, resortId, false) */
export async function deactivateRateItem(
  id: string,
  resortId: string,
): Promise<void> {
  await setRateItemActive(id, resortId, false);
}

export async function softDeleteRateItem(
  id: string,
  resortId: string,
): Promise<void> {
  await sql(
    `update rate_items
     set deleted_at = now(), active = false
     where id = $1 and resort_id = $2 and deleted_at is null`,
    [id, resortId],
  );
  await sql(
    `update rate_items
     set extra_bed_addon_id = null
     where resort_id = $1 and extra_bed_addon_id = $2`,
    [resortId, id],
  );
}

export async function restoreRateItem(
  id: string,
  resortId: string,
): Promise<void> {
  await sql(
    `update rate_items set deleted_at = null
     where id = $1 and resort_id = $2 and deleted_at is not null`,
    [id, resortId],
  );
}

export async function hardDeleteRateItem(
  id: string,
  resortId: string,
): Promise<void> {
  const existing = await getRateItem(id, resortId);
  if (!existing) {
    throw Object.assign(new Error("Rate not found"), { status: 404 });
  }
  await sql(
    `update rate_items
     set extra_bed_addon_id = null
     where resort_id = $1 and extra_bed_addon_id = $2`,
    [resortId, id],
  );
  await sql(
    `update media_assets set rate_item_id = null
     where resort_id = $1 and rate_item_id = $2`,
    [resortId, id],
  );
  await sql(
    `update bookings set rate_item_id = null
     where resort_id = $1 and rate_item_id = $2`,
    [resortId, id],
  );
  await sql(`delete from rate_items where id = $1 and resort_id = $2`, [
    id,
    resortId,
  ]);
}

export { unitTypeLabel } from "@/lib/rate-labels";
