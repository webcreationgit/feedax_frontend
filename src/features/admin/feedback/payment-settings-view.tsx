"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/hooks/use-translation";

import { testQrGatewayAction, updatePaymentSettingsAction } from "./actions";

interface MethodSettings {
  enabled: boolean;
  configured: boolean;
  country_codes: string[];
  errors: string[];
  credential_status?: Record<"merchant_id" | "api_key" | "webhook_secret", boolean>;
  connection_test_supported?: boolean;
}

export type PaymentConfiguration = Record<"cash" | "dynamix_qr", MethodSettings>;
type Country = { code: string; name_en: string; name_ne: string };

export function PaymentSettingsView({ settings, countries }: { settings: PaymentConfiguration | null; countries: Country[] }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";

  return (
    <div className="space-y-5">
      <PageHeader title={isNe ? "भुक्तानी सेटिङ" : "Payment Settings"} />
      {settings ? (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <MethodCard method="cash" settings={settings.cash} countries={countries} />
          <MethodCard method="dynamix_qr" settings={settings.dynamix_qr} countries={countries} />
        </div>
      ) : <Alert tone="danger">Payment settings could not be loaded.</Alert>}
    </div>
  );
}

function MethodCard({ method, settings, countries }: { method: keyof PaymentConfiguration; settings: MethodSettings; countries: Country[] }) {
  const router = useRouter();
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testing, startTesting] = useTransition();
  const [saved, action, saving] = useActionState(async (_: { success: boolean; message: string } | null, data: FormData) => {
    const result = await updatePaymentSettingsAction(method, data);
    if (result.success) {
      setTestResult(null);
      router.refresh();
    }
    return result;
  }, null);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        <h2 className="text-base font-bold text-ink">{method === "cash" ? (isNe ? "नगद भुक्तानी (COD)" : "Cash Payment (COD)") : "Dynamix QR"}</h2>
        <Badge tone={settings.enabled ? "success" : "neutral"}>{settings.enabled ? "Enabled" : "Disabled"}</Badge>
        <Badge tone={settings.configured ? "brand" : "warning"}>{settings.configured ? "Configured" : "Setup required"}</Badge>
      </div>
      <form key={JSON.stringify(settings)} action={action} className="space-y-4">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="enabled" defaultChecked={settings.enabled} className="size-4 accent-brand-700" />
          {isNe ? "भुक्तानी विधि सक्षम गर्नुहोस्" : "Enable payment method"}
        </label>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{isNe ? "उपलब्ध देशहरू" : "Available countries"}</legend>
          <div className="flex flex-wrap gap-4">
            {countries.map((country) => (
              <label key={country.code} className="flex items-center gap-2 text-sm">
                <input name="country_codes" value={country.code} type="checkbox" defaultChecked={settings.country_codes.includes(country.code)} className="accent-brand-700" />
                {isNe ? country.name_ne : country.name_en}
              </label>
            ))}
          </div>
        </fieldset>
        {method === "dynamix_qr" && (
          <>
            <p className="text-sm text-muted">Use the merchant credentials issued by your acquiring bank. API endpoints and callback signing protocol are configured on the server.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {([["merchant_id", "Merchant ID"], ["api_key", "API key"], ["webhook_secret", "Callback signing secret"]] as const).map(([field, label]) => (
                <FormField key={field} label={label} htmlFor={field}>
                  <Input id={field} name={field} type="password" autoComplete="new-password" placeholder={settings.credential_status?.[field] ? "Saved · enter value to replace" : ""} />
                </FormField>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input name="clear_credentials" type="checkbox" className="accent-brand-700" />
              Clear saved credentials on save
            </label>
          </>
        )}
        <Button type="submit" size="sm" loading={saving}>{isNe ? "सुरक्षित गर्नुहोस्" : "Save settings"}</Button>
      </form>
      {settings.errors.length > 0 && <Alert tone="warning">{settings.errors.join(" ")}</Alert>}
      {saved && <Alert tone={saved.success ? "success" : "danger"}>{saved.message}</Alert>}
      {method === "dynamix_qr" && (
        <div className="space-y-2 border-t border-line pt-3">
          <Button type="button" variant="secondary" size="sm" loading={testing} disabled={!settings.configured || !settings.connection_test_supported}
            onClick={() => startTesting(async () => setTestResult(await testQrGatewayAction()))}>Test gateway connection</Button>
          {!settings.connection_test_supported && <p className="text-xs text-muted">A read-only merchant test endpoint is required for connection testing.</p>}
          {testResult && <Alert tone={testResult.success ? "success" : "danger"}>{testResult.message}</Alert>}
        </div>
      )}
    </Card>
  );
}
