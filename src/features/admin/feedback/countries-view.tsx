"use client";

import { useActionState, useState, useTransition } from "react";

import { CountryFlag } from "@/components/common/country-flag";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";

import { deactivateCountryAction, saveCountryAction } from "./actions";

export interface CountryRow {
  id: number;
  code: string;
  name_en: string;
  name_ne: string;
  calling_code: string;
  currency: string;
  timezone: string;
  flag_emoji: string | null;
  mobile_regex: string;
  sms_provider: string;
  address_label: string | null;
  is_active: boolean;
  is_default: boolean;
}

export function CountriesView({
  countries,
  providers,
}: {
  countries: CountryRow[];
  providers: string[];
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [editing, setEditing] = useState<CountryRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [deactivating, startTransition] = useTransition();
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [state, action, pending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveCountryAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setEditing(null);
    } else {
      setError(res.message);
    }
    return res;
  }, null);

  function deactivate(country: CountryRow) {
    if (!window.confirm(isNe ? `${country.name_en} निष्क्रिय गर्ने?` : `Deactivate ${country.name_en}?`)) return;
    setError(null);
    setMessage(null);
    setDeactivatingId(country.id);
    startTransition(async () => {
      try {
        const res = await deactivateCountryAction(country.id);
        if (res.success) setMessage(res.message);
        else setError(res.message);
      } catch {
        setError(isNe ? "देशको स्थिति पुष्टि गर्न सकिएन। पुनः प्रयास गर्नुअघि पृष्ठ रिफ्रेस गर्नुहोस्।" : "Could not confirm the country status. Refresh the page before trying again.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "देश सेटिङ" : "Country settings"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "देश, कलिङ कोड, मुद्रा, समय क्षेत्र, मोबाइल ढाँचा र SMS प्रदायक व्यवस्थापन।" : "Manage countries, calling codes, currencies, timezones, mobile formats and SMS providers."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">
          {editing ? (isNe ? `देश सम्पादन: ${editing.name_en}` : `Edit country: ${editing.name_en}`) : (isNe ? "नयाँ देश थप्नुहोस्" : "Add country")}
        </h2>
        {state && !state.success && <Alert tone="danger" className="mb-3">{state.message}</Alert>}
        <form key={editing?.id ?? "new"} action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <FormField label={isNe ? "कोड (2 अक्षर)" : "Code (2 letters)"} htmlFor="c-code" required>
            <Input id="c-code" name="code" defaultValue={editing?.code ?? ""} maxLength={2} required disabled={!!editing} />
          </FormField>
          <FormField label={isNe ? "नाम (अंग्रेजी)" : "Name (English)"} htmlFor="c-en" required>
            <Input id="c-en" name="name_en" defaultValue={editing?.name_en ?? ""} required />
          </FormField>
          <FormField label={isNe ? "नाम (नेपाली)" : "Name (Nepali)"} htmlFor="c-ne" required>
            <Input id="c-ne" name="name_ne" defaultValue={editing?.name_ne ?? ""} required />
          </FormField>
          <FormField label={isNe ? "कलिङ कोड" : "Calling code"} htmlFor="c-call" required>
            <Input id="c-call" name="calling_code" defaultValue={editing?.calling_code ?? "+977"} required />
          </FormField>
          <FormField label={isNe ? "मुद्रा (3 अक्षर)" : "Currency (3 letters)"} htmlFor="c-cur" required>
            <Input id="c-cur" name="currency" defaultValue={editing?.currency ?? "NPR"} maxLength={3} required />
          </FormField>
          <FormField label={isNe ? "समय क्षेत्र" : "Timezone"} htmlFor="c-tz" required>
            <Input id="c-tz" name="timezone" defaultValue={editing?.timezone ?? "Asia/Kathmandu"} required />
          </FormField>
          <FormField label={isNe ? "झन्डा" : "Flag emoji"} htmlFor="c-flag">
            <Input id="c-flag" name="flag_emoji" defaultValue={editing?.flag_emoji ?? ""} maxLength={16} />
          </FormField>
          <FormField label={isNe ? "SMS प्रदायक" : "SMS provider"} htmlFor="c-sms" required>
            <Select id="c-sms" name="sms_provider" defaultValue={editing?.sms_provider ?? providers[0] ?? "sparrow"} required>
              {Array.from(new Set([...providers, "sparrow", "twilio", editing?.sms_provider ?? ""])).filter(Boolean).map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </Select>
          </FormField>
          <FormField label={isNe ? "मोबाइल ढाँचा (regex)" : "Mobile regex"} htmlFor="c-regex" required>
            <Input id="c-regex" name="mobile_regex" defaultValue={editing?.mobile_regex ?? "^(97|98)[0-9]{8}$"} required />
          </FormField>
          <FormField label={isNe ? "ठेगाना लेबल" : "Address label"} htmlFor="c-addr">
            <Input id="c-addr" name="address_label" defaultValue={editing?.address_label ?? ""} />
          </FormField>
          <FormField label={isNe ? "सक्रिय" : "Active"} htmlFor="c-active">
            <Select id="c-active" name="is_active" defaultValue={editing ? (editing.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "हो" : "Yes"}</option>
              <option value="0">{isNe ? "होइन" : "No"}</option>
            </Select>
          </FormField>
          <FormField label={isNe ? "पूर्वनिर्धारित" : "Default country"} htmlFor="c-def">
            <Select id="c-def" name="is_default" defaultValue={editing?.is_default ? "1" : "0"}>
              <option value="0">{isNe ? "होइन" : "No"}</option>
              <option value="1">{isNe ? "हो" : "Yes"}</option>
            </Select>
          </FormField>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={pending} disabled={deactivating}>{isNe ? "सुरक्षित गर्नुहोस्" : "Save country"}</Button>
            {editing && (
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                {isNe ? "रद्द" : "Cancel"}
              </Button>
            )}
          </div>
        </form>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                <th className="px-3 py-2">{isNe ? "देश" : "Country"}</th>
                <th className="px-3 py-2">{isNe ? "कोड" : "Code"}</th>
                <th className="px-3 py-2">{isNe ? "मुद्रा" : "Currency"}</th>
                <th className="px-3 py-2">{isNe ? "समय क्षेत्र" : "Timezone"}</th>
                <th className="px-3 py-2">SMS</th>
                <th className="px-3 py-2">{isNe ? "तयारी" : "Ready"}</th>
                <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {countries.map((country) => (
                <tr key={country.id} className="border-b border-line/60">
                  <td className="px-3 py-2 font-medium text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <CountryFlag code={country.code} label={isNe ? country.name_ne : country.name_en} />
                      {isNe ? country.name_ne : country.name_en}
                    </span>
                  </td>
                  <td className="px-3 py-2">{country.code} · {country.calling_code}</td>
                  <td className="px-3 py-2">{country.currency}</td>
                  <td className="px-3 py-2">{country.timezone}</td>
                  <td className="px-3 py-2">{country.sms_provider}</td>
                  <td className="px-3 py-2">
                    <Badge tone={providers.includes(country.sms_provider) ? "success" : "warning"}>
                      {providers.includes(country.sms_provider) ? (isNe ? "तयार" : "Ready") : (isNe ? "कन्फिगर बाँकी" : "Needs setup")}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={country.is_active ? "success" : "neutral"}>{country.is_active ? "active" : "inactive"}</Badge>
                    {country.is_default && <Badge tone="brand" className="ml-1">default</Badge>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1.5">
                      <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(country)}>
                        {isNe ? "सम्पादन" : "Edit"}
                      </Button>
                      {country.is_active && !country.is_default && (
                        <Button type="button" size="sm" variant="ghost" disabled={pending || deactivating} loading={deactivating && deactivatingId === country.id} onClick={() => deactivate(country)}>
                          {isNe ? "निष्क्रिय" : "Deactivate"}
                        </Button>
                      )}
                    </div>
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
