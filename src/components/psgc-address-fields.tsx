"use client";

import { useEffect, useMemo, useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/searchable-select";
import type { PsgcItem } from "@/lib/psgc";

async function loadJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}`);
  return (await res.json()) as T;
}

export function PsgcAddressFields({
  defaults,
}: {
  defaults?: {
    region_code?: string;
    province_code?: string;
    city_code?: string;
    barangay_code?: string;
    street_address?: string;
  };
}) {
  const [regions, setRegions] = useState<PsgcItem[]>([]);
  const [provinces, setProvinces] = useState<PsgcItem[]>([]);
  const [cities, setCities] = useState<PsgcItem[]>([]);
  const [barangays, setBarangays] = useState<PsgcItem[]>([]);
  const [regionCode, setRegionCode] = useState(defaults?.region_code ?? "");
  const [provinceCode, setProvinceCode] = useState(
    defaults?.province_code ?? "",
  );
  const [cityCode, setCityCode] = useState(defaults?.city_code ?? "");
  const [barangayCode, setBarangayCode] = useState(
    defaults?.barangay_code ?? "",
  );
  const [street, setStreet] = useState(defaults?.street_address ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadJson<PsgcItem[]>("/api/psgc/regions")
      .then(setRegions)
      .catch(() => setError("Could not load PSGC regions"));
  }, []);

  useEffect(() => {
    if (!regionCode) return;
    let cancelled = false;
    (async () => {
      try {
        const prov = await loadJson<PsgcItem[]>(
          `/api/psgc/provinces?region=${encodeURIComponent(regionCode)}`,
        );
        if (cancelled) return;
        setProvinces(prov);
        if (prov.length === 0) {
          const cityRows = await loadJson<PsgcItem[]>(
            `/api/psgc/cities?region=${encodeURIComponent(regionCode)}`,
          );
          if (!cancelled) setCities(cityRows);
        }
      } catch {
        if (!cancelled) setError("Could not load provinces/cities");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [regionCode]);

  useEffect(() => {
    if (!regionCode) return;
    if (!provinceCode) return;
    let cancelled = false;
    const qs = new URLSearchParams({ region: regionCode, province: provinceCode });
    loadJson<PsgcItem[]>(`/api/psgc/cities?${qs}`)
      .then((rows) => {
        if (!cancelled) setCities(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load cities");
      });
    return () => {
      cancelled = true;
    };
  }, [regionCode, provinceCode]);

  useEffect(() => {
    if (!cityCode) return;
    let cancelled = false;
    loadJson<PsgcItem[]>(
      `/api/psgc/barangays?city=${encodeURIComponent(cityCode)}`,
    )
      .then((rows) => {
        if (!cancelled) setBarangays(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load barangays");
      });
    return () => {
      cancelled = true;
    };
  }, [cityCode]);

  const regionName = useMemo(
    () => regions.find((r) => r.code === regionCode)?.name ?? "",
    [regions, regionCode],
  );
  const provinceName = useMemo(
    () => provinces.find((p) => p.code === provinceCode)?.name ?? "",
    [provinces, provinceCode],
  );
  const cityName = useMemo(
    () => cities.find((c) => c.code === cityCode)?.name ?? "",
    [cities, cityCode],
  );
  const barangayName = useMemo(
    () => barangays.find((b) => b.code === barangayCode)?.name ?? "",
    [barangays, barangayCode],
  );

  function onRegionChange(code: string) {
    setRegionCode(code);
    setProvinceCode("");
    setProvinces([]);
    setCities([]);
    setCityCode("");
    setBarangays([]);
    setBarangayCode("");
  }

  function onProvinceChange(code: string) {
    setProvinceCode(code);
    setCities([]);
    setCityCode("");
    setBarangays([]);
    setBarangayCode("");
  }

  function onCityChange(code: string) {
    setCityCode(code);
    setBarangays([]);
    setBarangayCode("");
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="region_code" value={regionCode} />
      <input type="hidden" name="region_name" value={regionName} />
      <input type="hidden" name="province_code" value={provinceCode} />
      <input type="hidden" name="province_name" value={provinceName} />
      <input type="hidden" name="city_code" value={cityCode} />
      <input type="hidden" name="city_name" value={cityName} />
      <input type="hidden" name="barangay_code" value={barangayCode} />
      <input type="hidden" name="barangay_name" value={barangayName} />

      <Field>
        <FieldLabel>Region</FieldLabel>
        <SearchableSelect
          options={regions.map((r) => ({ value: r.code, label: r.name }))}
          value={regionCode}
          onChange={onRegionChange}
          placeholder="Search region…"
        />
      </Field>
      {provinces.length > 0 ? (
        <Field>
          <FieldLabel>Province</FieldLabel>
          <SearchableSelect
            options={provinces.map((p) => ({ value: p.code, label: p.name }))}
            value={provinceCode}
            onChange={onProvinceChange}
            placeholder="Search province…"
            disabled={!regionCode}
          />
        </Field>
      ) : null}
      <Field>
        <FieldLabel>City / Municipality</FieldLabel>
        <SearchableSelect
          options={cities.map((c) => ({ value: c.code, label: c.name }))}
          value={cityCode}
          onChange={onCityChange}
          placeholder="Search city or municipality…"
          disabled={!regionCode || (provinces.length > 0 && !provinceCode)}
        />
      </Field>
      <Field>
        <FieldLabel>Barangay</FieldLabel>
        <SearchableSelect
          options={barangays.map((b) => ({ value: b.code, label: b.name }))}
          value={barangayCode}
          onChange={setBarangayCode}
          placeholder="Search barangay…"
          disabled={!cityCode}
        />
      </Field>
      <Field className="sm:col-span-2">
        <FieldLabel htmlFor="street_address">Street / landmark</FieldLabel>
        <Input
          id="street_address"
          name="street_address"
          value={street}
          onChange={(e) => setStreet(e.target.value)}
          placeholder="Subdivision, street, or landmark"
        />
      </Field>
      {error ? (
        <p className="text-sm text-destructive sm:col-span-2">{error}</p>
      ) : null}
    </div>
  );
}
