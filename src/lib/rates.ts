import { nanoid } from "nanoid";
import { sql } from "@/lib/db";
import { pesosToCentavos } from "@/lib/money";
import type { RateItem } from "@/lib/types";

export async function listRateItems(resortId: string): Promise<RateItem[]> {
  const rows = await sql<RateItem>(
    `select * from rate_items where resort_id = $1 order by sort_order asc, name asc`,
    [resortId],
  );
  return rows.map((r) => ({
    ...r,
    capacity: Number(r.capacity),
    weekday_rate_centavos: Number(r.weekday_rate_centavos),
    weekend_rate_centavos: Number(r.weekend_rate_centavos),
    active: Boolean(r.active),
    sort_order: Number(r.sort_order),
  }));
}

export async function listActiveRateItems(resortId: string): Promise<RateItem[]> {
  return (await listRateItems(resortId)).filter((r) => r.active);
}

export async function createRateItem(input: {
  resortId: string;
  name: string;
  description?: string;
  capacity: number;
  weekdayPesos: number;
  weekendPesos: number;
}): Promise<RateItem> {
  if (!input.name.trim()) {
    throw new Error("Rate name is required");
  }
  if (!Number.isFinite(input.capacity) || input.capacity < 1) {
    throw new Error("Capacity must be at least 1 guest");
  }
  if (!(input.weekdayPesos > 0) || !(input.weekendPesos > 0)) {
    throw new Error("Weekday and weekend rates must be greater than 0");
  }
  const id = `rate_${nanoid(8)}`;
  await sql(
    `insert into rate_items (
      id, resort_id, name, description, capacity,
      weekday_rate_centavos, weekend_rate_centavos, active, sort_order
    ) values ($1,$2,$3,$4,$5,$6,$7,true,$8)`,
    [
      id,
      input.resortId,
      input.name.trim(),
      input.description?.trim() ?? "",
      Math.max(1, Math.round(input.capacity)),
      pesosToCentavos(input.weekdayPesos),
      pesosToCentavos(input.weekendPesos),
      Date.now() % 1000,
    ],
  );
  const rows = await sql<RateItem>(`select * from rate_items where id = $1`, [id]);
  return rows[0]!;
}

export async function deactivateRateItem(id: string, resortId: string): Promise<void> {
  await sql(
    `update rate_items set active = false where id = $1 and resort_id = $2`,
    [id, resortId],
  );
}
