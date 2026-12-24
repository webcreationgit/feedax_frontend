"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import { AuthClientError, postAuth } from "@/lib/auth/client";
import { normalizeCountryMobile } from "@/lib/country-mobile";

interface CountryOption {
  code: string;
  name_en: string;
  name_ne: string;
  calling_code: string;
}

const FALLBACK_COUNTRIES: CountryOption[] = [
  { code: "NP", name_en: "Nepal", name_ne: "नेपाल", calling_code: "+977" },
  { code: "IN", name_en: "India", name_ne: "भारत", calling_code: "+91" },
];

export function ForgotPasswordForm() {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const [countries, setCountries] = useState<CountryOption[]>(FALLBACK_COUNTRIES);
  const [countryCode, setCountryCode] = useState("NP");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/public/countries", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { countries?: CountryOption[] } | null) => {
        const list = payload?.countries ?? [];
        if (list.length > 0) {
          setCountries(list);
          setCountryCode(list.find((c) => c.code === "NP")?.code ?? list[0].code);
        }
      })
      .catch(() => undefined);
  }, []);

  const selectedCountry = countries.find((c) => c.code === countryCode) ?? countries[0];

  async function requestCode() {
    const normalized = normalizeCountryMobile(mobile, selectedCountry?.calling_code ?? "+977");
    if (!normalized) {
      setError(t("auth.error.mobileInvalid"));
      return;
    }
    setPending(true);
    setError(null);
    try {
      await postAuth("/api/auth/otp/request", { mobile: normalized, purpose: "reset_password" });
      setMobile(normalized);
      setSent(true);
    } catch (err) {
      setError(err instanceof AuthClientError ? err.message : t("auth.error.generic"));
    } finally {
      setPending(false);
    }
  }

  async function resetPassword() {
    setPending(true);
    setError(null);
    try {
      await postAuth("/api/auth/password/reset", {
        mobile,
        code,
        password,
        password_confirmation: confirm,
      });
      setSuccess(isNe ? "पासवर्ड परिवर्तन भयो। कृपया फेरि लगइन गर्नुहोस्।" : "Password reset. Please sign in again.");
      router.push("/login");
    } catch (err) {
      setError(err instanceof AuthClientError ? err.message : t("auth.error.generic"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-card">
      <h1 className="text-xl font-bold text-ink">
        {isNe ? "पासवर्ड रिसेट" : "Reset password"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {isNe
          ? "दर्ता भएको मोबाइल नम्बरमा पठाइएको कोडबाट नयाँ पासवर्ड सेट गर्नुहोस्।"
          : "Set a new password using the code sent to your registered mobile number."}
      </p>

      {error && <Alert className="mt-4" tone="danger">{error}</Alert>}
      {success && <Alert className="mt-4" tone="success">{success}</Alert>}

      <div className="mt-5 space-y-4">
        {countries.length > 1 && (
          <FormField label={isNe ? "देश" : "Country"} htmlFor="reset-country" required>
            <Select
              id="reset-country"
              value={selectedCountry?.code ?? "NP"}
              disabled={sent || pending}
              onChange={(e) => setCountryCode(e.target.value)}
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {isNe ? country.name_ne : country.name_en} ({country.calling_code})
                </option>
              ))}
            </Select>
          </FormField>
        )}
        <FormField label={t("auth.mobile.label")} htmlFor="reset-mobile" required>
          <Input
            id="reset-mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            disabled={sent || pending}
            placeholder={t("auth.mobile.placeholder")}
          />
        </FormField>

        {!sent ? (
          <Button className="w-full" loading={pending} onClick={() => void requestCode()}>
            {t("auth.otp.send")}
          </Button>
        ) : (
          <>
            <FormField label={t("auth.otp.codeLabel")} htmlFor="reset-code" required>
              <Input
                id="reset-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                maxLength={6}
              />
            </FormField>
            <FormField label={isNe ? "नयाँ पासवर्ड" : "New password"} htmlFor="reset-password" required>
              <PasswordInput
                id="reset-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                showLabel={t("auth.password.show")}
                hideLabel={t("auth.password.hide")}
              />
            </FormField>
            <FormField label={isNe ? "पासवर्ड पुष्टि" : "Confirm password"} htmlFor="reset-confirm" required>
              <PasswordInput
                id="reset-confirm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                showLabel={t("auth.password.show")}
                hideLabel={t("auth.password.hide")}
              />
            </FormField>
            <Button className="w-full" loading={pending} onClick={() => void resetPassword()}>
              {isNe ? "पासवर्ड सुरक्षित गर्नुहोस्" : "Save new password"}
            </Button>
          </>
        )}
      </div>

      <p className="mt-5 text-center text-xs text-muted">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          {t("auth.backToLogin")}
        </Link>
      </p>
    </div>
  );
}
