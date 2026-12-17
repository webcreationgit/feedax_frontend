"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";

import { saveVeterinarianAction } from "./actions";

export interface VeterinarianRow {
  id: number;
  full_name: string;
  mobile: string;
  email: string | null;
  qualification: string | null;
  specialization: string | null;
  license_number: string | null;
  country_id: number | null;
  province_id?: number | null;
  district_id?: number | null;
  municipality_id?: number | null;
  province?: { id: number; name_en: string; name_ne: string | null } | null;
  district?: { id: number; name_en: string; name_ne: string | null } | null;
  municipality?: { id: number; name_en: string; name_ne: string | null } | null;
  available_days: number[] | null;
  available_from: string | null;
  available_to: string | null;
  is_active: boolean;
  notes: string | null;
}

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function VeterinariansView({
  veterinarians,
  countries,
}: {
  veterinarians: VeterinarianRow[];
  countries: Array<{ id: number; code: string; name_en: string }>;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [editing, setEditing] = useState<VeterinarianRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  type RegionOpt = { id: number; name_en: string; name_ne?: string | null };
  const [provinceId, setProvinceId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [municipalityId, setMunicipalityId] = useState("");
  const [provinces, setProvinces] = useState<RegionOpt[]>([]);
  const [districts, setDistricts] = useState<RegionOpt[]>([]);
  const [municipalities, setMunicipalities] = useState<RegionOpt[]>([]);

  useEffect(() => {
    fetch("/api/public/regions?level=province")
      .then((r) => (r.ok ? r.json() : { regions: [] }))
      .then((j) => setProvinces(Array.isArray(j.regions) ? j.regions : []))
      .catch(() => setProvinces([]));
  }, []);

  useEffect(() => {
    if (!provinceId) {
      setDistricts([]);
      return;
    }
    fetch(`/api/public/regions?parent_id=${encodeURIComponent(provinceId)}`)
      .then((r) => (r.ok ? r.json() : { regions: [] }))
      .then((j) => setDistricts(Array.isArray(j.regions) ? j.regions : []))
      .catch(() => setDistricts([]));
  }, [provinceId]);

  useEffect(() => {
    if (!districtId) {
      setMunicipalities([]);
      return;
    }
    fetch(`/api/public/regions?parent_id=${encodeURIComponent(districtId)}`)
      .then((r) => (r.ok ? r.json() : { regions: [] }))
      .then((j) => setMunicipalities(Array.isArray(j.regions) ? j.regions : []))
      .catch(() => setMunicipalities([]));
  }, [districtId]);

  function startEdit(vet: VeterinarianRow | null) {
    setEditing(vet);
    setProvinceId(vet?.province_id ? String(vet.province_id) : "");
    setDistrictId(vet?.district_id ? String(vet.district_id) : "");
    setMunicipalityId(vet?.municipality_id ? String(vet.municipality_id) : "");
  }
  const [state, action, pending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveVeterinarianAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setEditing(null);
      router.refresh();
    } else setError(res.message);
    return res;
  }, null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "पशु चिकित्सकहरू" : "Veterinarians"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "पशु चिकित्सक प्रोफाइल, योग्यता, इजाजतपत्र र उपलब्धता व्यवस्थापन।" : "Manage veterinarian profiles, qualifications, licenses and availability."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">
          {editing ? (isNe ? `सम्पादन: ${editing.full_name}` : `Edit: ${editing.full_name}`) : (isNe ? "नयाँ पशु चिकित्सक" : "Add veterinarian")}
        </h2>
        {state && !state.success && <Alert tone="danger" className="mb-3">{state.message}</Alert>}
        <form key={editing?.id ?? "new"} action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <FormField label={isNe ? "पूरा नाम" : "Full name"} htmlFor="v-name" required>
            <Input id="v-name" name="full_name" defaultValue={editing?.full_name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "मोबाइल" : "Mobile"} htmlFor="v-mobile" required>
            <Input id="v-mobile" name="mobile" defaultValue={editing?.mobile ?? ""} required />
          </FormField>
          <FormField label={isNe ? "ईमेल" : "Email"} htmlFor="v-email">
            <Input id="v-email" name="email" type="email" defaultValue={editing?.email ?? ""} />
          </FormField>
          <FormField label={isNe ? "योग्यता" : "Qualification"} htmlFor="v-qual">
            <Input id="v-qual" name="qualification" defaultValue={editing?.qualification ?? ""} />
          </FormField>
          <FormField label={isNe ? "विशेषज्ञता" : "Specialization"} htmlFor="v-spec">
            <Input id="v-spec" name="specialization" defaultValue={editing?.specialization ?? ""} />
          </FormField>
          <FormField label={isNe ? "इजाजतपत्र नम्बर" : "License number"} htmlFor="v-license">
            <Input id="v-license" name="license_number" defaultValue={editing?.license_number ?? ""} />
          </FormField>
          <FormField label={isNe ? "देश" : "Country"} htmlFor="v-country">
            <Select id="v-country" name="country_id" defaultValue={editing?.country_id ? String(editing.country_id) : ""}>
              <option value="">{isNe ? "छान्नुहोस्" : "Select"}</option>
              {countries.map((c) => <option key={c.id} value={c.id}>{c.name_en} ({c.code})</option>)}
            </Select>
          </FormField>
          <FormField label={isNe ? "प्रदेश" : "Province"} htmlFor="v-province">
            <Select
              id="v-province"
              name="province_id"
              value={provinceId}
              onChange={(e) => {
                setProvinceId(e.target.value);
                setDistrictId("");
                setMunicipalityId("");
              }}
            >
              <option value="">{isNe ? "छान्नुहोस्" : "Select province"}</option>
              {provinces.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {isNe && p.name_ne ? p.name_ne : p.name_en}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "जिल्ला" : "District"} htmlFor="v-district">
            <Select
              id="v-district"
              name="district_id"
              value={districtId}
              disabled={!provinceId}
              onChange={(e) => {
                setDistrictId(e.target.value);
                setMunicipalityId("");
              }}
            >
              <option value="">{isNe ? "छान्नुहोस्" : "Select district"}</option>
              {districts.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {isNe && d.name_ne ? d.name_ne : d.name_en}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "नगरपालिका / गाउँपालिका" : "Municipality"} htmlFor="v-municipality">
            <Select
              id="v-municipality"
              name="municipality_id"
              value={municipalityId}
              disabled={!districtId}
              onChange={(e) => setMunicipalityId(e.target.value)}
            >
              <option value="">{isNe ? "छान्नुहोस्" : "Select municipality"}</option>
              {municipalities.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {isNe && m.name_ne ? m.name_ne : m.name_en}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "उपलब्ध समय देखि" : "Available from"} htmlFor="v-from">
            <Input id="v-from" name="available_from" type="time" defaultValue={editing?.available_from ?? "09:00"} />
          </FormField>
          <FormField label={isNe ? "उपलब्ध समय सम्म" : "Available to"} htmlFor="v-to">
            <Input id="v-to" name="available_to" type="time" defaultValue={editing?.available_to ?? "17:00"} />
          </FormField>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="mb-1.5 text-xs font-semibold text-ink">{isNe ? "उपलब्ध दिनहरू" : "Available days"}</p>
            <div className="flex flex-wrap gap-3">
              {dayLabels.map((label, index) => (
                <label key={label} className="inline-flex items-center gap-1.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="available_days"
                    value={index}
                    defaultChecked={editing ? (editing.available_days ?? []).includes(index) : index !== 6}
                    className="size-4 accent-brand-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="v-active">
            <Select id="v-active" name="is_active" defaultValue={editing ? (editing.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <FormField label={isNe ? "नोट" : "Notes"} htmlFor="v-notes">
            <Textarea id="v-notes" name="notes" rows={1} defaultValue={editing?.notes ?? ""} />
          </FormField>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={pending}>{isNe ? "सुरक्षित" : "Save veterinarian"}</Button>
            {editing && <Button type="button" variant="secondary" onClick={() => startEdit(null)}>{isNe ? "रद्द" : "Cancel"}</Button>}
          </div>
        </form>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                <th className="px-3 py-2">{isNe ? "नाम" : "Name"}</th>
                <th className="px-3 py-2">{isNe ? "सम्पर्क" : "Contact"}</th>
                <th className="px-3 py-2">{isNe ? "स्थान" : "Location"}</th>
                <th className="px-3 py-2">{isNe ? "योग्यता / इजाजत" : "Qualification / license"}</th>
                <th className="px-3 py-2">{isNe ? "उपलब्धता" : "Availability"}</th>
                <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {veterinarians.map((vet) => (
                <tr key={vet.id} className="border-b border-line/60">
                  <td className="px-3 py-2">
                    <p className="font-medium text-ink">{vet.full_name}</p>
                    <p className="text-xs text-muted">{vet.specialization ?? "—"}</p>
                  </td>
                  <td className="px-3 py-2 text-xs">{vet.mobile}<br />{vet.email ?? ""}</td>
                  <td className="px-3 py-2 text-xs">
                    {[vet.municipality, vet.district, vet.province]
                      .filter(Boolean)
                      .map((r) => (isNe && r?.name_ne ? r.name_ne : r?.name_en))
                      .join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2 text-xs">{vet.qualification ?? "—"}<br />{vet.license_number ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    {(vet.available_days ?? []).map((d) => dayLabels[d]).join(", ") || "—"}
                    <br />{vet.available_from ?? "—"} → {vet.available_to ?? "—"}
                  </td>
                  <td className="px-3 py-2"><Badge tone={vet.is_active ? "success" : "neutral"}>{vet.is_active ? "active" : "inactive"}</Badge></td>
                  <td className="px-3 py-2 text-right">
                    <Button type="button" size="sm" variant="secondary" onClick={() => startEdit(vet)}>{isNe ? "सम्पादन" : "Edit"}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
