export type PsgcItem = {
  code: string;
  name: string;
};

const PSGC_BASE = "https://psgc.gitlab.io/api";

async function fetchPsgc<T>(path: string): Promise<T> {
  const res = await fetch(`${PSGC_BASE}${path}`, {
    next: { revalidate: 86_400 },
  });
  if (!res.ok) {
    throw new Error(`PSGC ${path} failed (${res.status})`);
  }
  return (await res.json()) as T;
}

function mapItems(
  rows: { code: string; name: string }[],
): PsgcItem[] {
  return rows
    .map((r) => ({ code: r.code, name: r.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function listRegions(): Promise<PsgcItem[]> {
  return mapItems(await fetchPsgc<{ code: string; name: string }[]>("/regions.json"));
}

export async function listProvinces(regionCode: string): Promise<PsgcItem[]> {
  return mapItems(
    await fetchPsgc<{ code: string; name: string }[]>(
      `/regions/${encodeURIComponent(regionCode)}/provinces.json`,
    ),
  );
}

/** Cities under a province, or under a region when there is no province (e.g. NCR). */
export async function listCities(input: {
  regionCode: string;
  provinceCode?: string;
}): Promise<PsgcItem[]> {
  if (input.provinceCode) {
    return mapItems(
      await fetchPsgc<{ code: string; name: string }[]>(
        `/provinces/${encodeURIComponent(input.provinceCode)}/cities-municipalities.json`,
      ),
    );
  }
  return mapItems(
    await fetchPsgc<{ code: string; name: string }[]>(
      `/regions/${encodeURIComponent(input.regionCode)}/cities-municipalities.json`,
    ),
  );
}

export async function listBarangays(cityCode: string): Promise<PsgcItem[]> {
  return mapItems(
    await fetchPsgc<{ code: string; name: string }[]>(
      `/cities-municipalities/${encodeURIComponent(cityCode)}/barangays.json`,
    ),
  );
}

export function formatLocationLabel(parts: {
  street_address?: string;
  barangay_name?: string;
  city_name?: string;
  province_name?: string;
  region_name?: string;
}): string {
  return [
    parts.street_address?.trim(),
    parts.barangay_name?.trim(),
    parts.city_name?.trim(),
    parts.province_name?.trim(),
    parts.region_name?.trim(),
  ]
    .filter(Boolean)
    .join(", ");
}
