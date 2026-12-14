import type { RateUnitType } from "@/lib/types";

export function unitTypeLabel(unitType: RateUnitType): string {
  if (unitType === "room") return "Room";
  if (unitType === "other") return "Other Stay";
  if (unitType === "villa") return "Villa";
  return "Add-on";
}
