"use client";

import { useMemo, useState } from "react";

import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import type { AdminRegion } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";

function resolveAncestors(regions: AdminRegion[], regionId: number | null) {
  const byId = new Map(regions.map((r) => [r.id, r]));
  let current = regionId ? byId.get(regionId) : undefined;
  const levels: Record<string, string> = {
    province: "",
    district: "",
    municipality: "",
    ward: "",
  };
  while (current) {
    levels[current.level] = String(current.id);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }
  return levels;
}

/**
 * Cascading Nepal Province -> District -> Municipality -> Ward selector.
 * Emits the deepest chosen `region_id` (and `ward_number` when picked) in hidden/select fields.
 */
export function RegionPicker({
  regions,
  name = "region_id",
  wardName = "ward_number",
  defaultRegionId = null,
  defaultWardNumber = null,
  error,
}: {
  regions: AdminRegion[];
  name?: string;
  wardName?: string;
  defaultRegionId?: number | null;
  defaultWardNumber?: number | null;
  error?: string;
}) {
  const { locale, t } = useTranslation();
  const initial = useMemo(
    () => resolveAncestors(regions, defaultRegionId),
    [regions, defaultRegionId],
  );

  const [provinceId, setProvinceId] = useState(initial.province);
  const [districtId, setDistrictId] = useState(initial.district);
  const [municipalityId, setMunicipalityId] = useState(initial.municipality);
  const [wardId, setWardId] = useState(initial.ward);
  const [wardNumber, setWardNumber] = useState(
    defaultWardNumber ? String(defaultWardNumber) : "",
  );

  const provinces = useMemo(
    () => regions.filter((r) => r.level === "province"),
    [regions],
  );
  const districts = useMemo(
    () =>
      provinceId
        ? regions.filter(
            (r) => r.level === "district" && String(r.parent_id) === provinceId,
          )
        : [],
    [regions, provinceId],
  );
  const municipalities = useMemo(
    () =>
      districtId
        ? regions.filter(
            (r) => r.level === "municipality" && String(r.parent_id) === districtId,
          )
        : [],
    [regions, districtId],
  );
  const wards = useMemo(
    () =>
      municipalityId
        ? regions.filter(
            (r) => r.level === "ward" && String(r.parent_id) === municipalityId,
          )
        : [],
    [regions, municipalityId],
  );

  const resolvedId = wardId || municipalityId || districtId || provinceId || "";
  const labelFor = (r: AdminRegion) => (locale === "ne" ? r.name_ne : r.name_en);

  return (
    <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name={name} value={resolvedId} />

      <FormField label={t("address.province")} htmlFor={`${name}_province`} error={error}>
        <Select
          id={`${name}_province`}
          value={provinceId}
          onChange={(e) => {
            setProvinceId(e.target.value);
            setDistrictId("");
            setMunicipalityId("");
            setWardId("");
            setWardNumber("");
          }}
        >
          <option value="">{t("admin.value.notSet")}</option>
          {provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {labelFor(p)}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label={t("address.district")} htmlFor={`${name}_district`}>
        <Select
          id={`${name}_district`}
          value={districtId}
          disabled={!provinceId || districts.length === 0}
          onChange={(e) => {
            setDistrictId(e.target.value);
            setMunicipalityId("");
            setWardId("");
            setWardNumber("");
          }}
        >
          <option value="">{t("admin.value.notSet")}</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {labelFor(d)}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label={t("address.municipality")} htmlFor={`${name}_municipality`}>
        <Select
          id={`${name}_municipality`}
          value={municipalityId}
          disabled={!districtId || municipalities.length === 0}
          onChange={(e) => {
            setMunicipalityId(e.target.value);
            setWardId("");
            setWardNumber("");
          }}
        >
          <option value="">{t("admin.value.notSet")}</option>
          {municipalities.map((m) => (
            <option key={m.id} value={m.id}>
              {labelFor(m)}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label={t("address.ward")} htmlFor={`${name}_ward`}>
        {wards.length > 0 ? (
          <Select
            id={`${name}_ward`}
            value={wardId}
            disabled={!municipalityId}
            onChange={(e) => setWardId(e.target.value)}
          >
            <option value="">{t("admin.value.notSet")}</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {labelFor(w)}
              </option>
            ))}
          </Select>
        ) : (
          <Select
            id={`${name}_ward`}
            name={wardName}
            value={wardNumber}
            disabled={!municipalityId}
            onChange={(e) => setWardNumber(e.target.value)}
          >
            <option value="">{t("admin.value.notSet")}</option>
            {Array.from({ length: 35 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {locale === "ne" ? `वडा नं. ${n}` : `Ward ${n}`}
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </div>
  );
}
