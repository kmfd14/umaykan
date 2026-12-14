import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import { pesosToCentavos } from "@/lib/money";
import type { RateItem, RateKind, RateUnitType } from "@/lib/types";

function mapRate(r: RateItem): RateItem {
  return {
    ...r,
    capacity: Number(r.capacity),
    area_sqm: Math.max(0, Number(r.area_sqm ?? 0)),
    weekday_rate_centavos: Number(r.weekday_rate_centavos),
    weekend_rate_centavos: Number(r.weekend_rate_centavos),
    active: Boolean(r.active),
    sort_order: Number(r.sort_order),
    kind: (r.kind === "addon" ? "addon" : "stay") as RateKind,
    unit_type: (r.unit_type ?? "villa") as RateUnitType,
  };
}

export async function listRateItems(resortId: string): Promise<RateItem[]> {
  const rows = await sql<RateItem>(
    `select * from rate_items where resort_id = $1 order by sort_order asc, name asc`,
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

export async function createRateItem(input: {
  resortId: string;
  name: string;
  description?: string;
  capacity: number;
  areaSqm?: number;
  weekdayPesos: number;
  weekendPesos: number;
  kind?: RateKind;
  unitType?: RateUnitType;
}): Promise<RateItem> {
  const kind: RateKind = input.kind === "addon" ? "addon" : "stay";
  const unitType: RateUnitType =
    kind === "addon"
      ? ""
      : input.unitType === "room" || input.unitType === "other"
        ? input.unitType
        : "villa";
  const id = `rate_${nanoid(8)}`;
  const weekday = pesosToCentavos(input.weekdayPesos);
  const weekend =
    kind === "addon" ? weekday : pesosToCentavos(input.weekendPesos);
  const areaSqm =
    kind === "addon" ? 0 : Math.max(0, Math.round(Number(input.areaSqm ?? 0)));
  await sql(
    `insert into rate_items (
      id, resort_id, name, description, capacity, area_sqm,
      weekday_rate_centavos, weekend_rate_centavos, active, sort_order,
      kind, unit_type
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,true,$9,$10,$11)`,
    [
      id,
      input.resortId,
      input.name.trim(),
      input.description?.trim() ?? "",
      Math.max(1, input.capacity),
      areaSqm,
      weekday,
      weekend,
      Date.now() % 1000,
      kind,
      unitType,
    ],
  );
  const rows = await sql<RateItem>(`select * from rate_items where id = $1`, [id]);
  return mapRate(rows[0]!);
}

export async function deactivateRateItem(id: string, resortId: string): Promise<void> {
  await sql(
    `update rate_items set active = false where id = $1 and resort_id = $2`,
    [id, resortId],
  );
}

export { unitTypeLabel } from "@/lib/rate-labels";
