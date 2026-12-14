import type { SiteAmenity, SiteFact } from "@/lib/types";

export const DEFAULT_HERO_SUPPORT =
  "A whole-house staycation made for barkada weekends: private water, long meals, and no hotel lobby energy.";

export const DEFAULT_ABOUT_EXTRA =
  "Mornings start slow by the pool, afternoons are for inihaw, nights stay cool under the acacia. House rules and inclusions are confirmed in Facebook chat before deposit.";

export const DEFAULT_SITE_FACTS: SiteFact[] = [
  { label: "Guests", detail: "Up to 12, whole villa only" },
  { label: "Check-in", detail: "2:00 PM" },
  { label: "Check-out", detail: "12:00 NN (Manila)" },
  { label: "Deposit", detail: "GCash or bank transfer" },
  { label: "Balance", detail: "Due on arrival" },
  { label: "Quiet hours", detail: "After 10 PM for neighbors" },
];

export const DEFAULT_SITE_AMENITIES: SiteAmenity[] = [
  {
    title: "Private pool",
    body: "Salt-friendly lounge chairs, shallow step for kids, night lights for tropa photos.",
  },
  {
    title: "Grill-ready yard",
    body: "Charcoal grill, outdoor sink, and a long table that seats the whole barkada.",
  },
  {
    title: "Whole house",
    body: "No shared lobby. Bedrooms, kitchen, and living room are yours for the stay.",
  },
  {
    title: "Quiet cul-de-sac",
    body: "Easy Grab drop-off, parking for two cars, walkable sari-sari for ice.",
  },
];

export function parseSiteFacts(value: unknown): SiteFact[] {
  const rows = parseJsonArray(value);
  return rows
    .map((row) => ({
      label: String((row as SiteFact).label ?? "").trim(),
      detail: String((row as SiteFact).detail ?? "").trim(),
    }))
    .filter((row) => row.label || row.detail);
}

export function parseSiteAmenities(value: unknown): SiteAmenity[] {
  const rows = parseJsonArray(value);
  return rows
    .map((row) => ({
      title: String((row as SiteAmenity).title ?? "").trim(),
      body: String((row as SiteAmenity).body ?? "").trim(),
    }))
    .filter((row) => row.title || row.body);
}

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function siteFactsToJson(facts: SiteFact[]): string {
  return JSON.stringify(
    facts
      .map((f) => ({
        label: f.label.trim(),
        detail: f.detail.trim(),
      }))
      .filter((f) => f.label || f.detail),
  );
}

export function siteAmenitiesToJson(amenities: SiteAmenity[]): string {
  return JSON.stringify(
    amenities
      .map((a) => ({
        title: a.title.trim(),
        body: a.body.trim(),
      }))
      .filter((a) => a.title || a.body),
  );
}
