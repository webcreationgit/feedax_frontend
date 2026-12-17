"use client";

import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { CountryFlag } from "@/components/common/country-flag";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useTranslation } from "@/hooks/use-translation";
import { AuthClientError, postAuth } from "@/lib/auth/client";
import type { AuthResponse } from "@/lib/auth/types";
import type { TranslationKey } from "@/lib/i18n";
import { normalizeNepalMobile } from "@/lib/nepal-mobile";
import { resetBrowserQueryClient } from "@/lib/query/query-client";
import { cn } from "@/utils/cn";

import type { RegionOption } from "@/features/registration/types";

const OTP_PATTERN = /^[0-9]{6}$/;
const OTP_EXPIRY_SECONDS = 300;

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}
const FULL_STEPS = [
  "register.step.personal",
  "register.step.address",
  "register.step.verify",
] as const satisfies ReadonlyArray<TranslationKey>;
const NO_OTP_STEPS = [
  "register.step.personal",
  "register.step.address",
] as const satisfies ReadonlyArray<TranslationKey>;

interface CountryOption {
  id: number;
  code: string;
  name_en: string;
  name_ne: string;
  calling_code: string;
  currency: string;
  timezone: string;
  flag_emoji: string | null;
  mobile_regex: string;
  address_label: string | null;
  is_default: boolean;
}

interface FormState {
  countryCode: string;
  name: string;
  mobile: string;
  password: string;
  provinceId: string;
  districtId: string;
  municipalityId: string;
  wardId: string;
  wardNumber: string;
  village: string;
  state: string;
  districtName: string;
  consent: boolean;
  code: string;
}

function normalizeMobileForCountry(raw: string, country: CountryOption | null): string | null {
  if (!country) return null;
  const cleaned = raw.trim().replace(/[\s\-()]+/g, "");
  if (!cleaned) return null;
  const calling = country.calling_code.replace(/^\+/, "");
  let national = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
  if (national.startsWith(calling)) national = national.slice(calling.length);
  national = national.replace(/^0+/, "");
  try {
    const pattern = new RegExp(`^${country.mobile_regex}$`);
    if (!pattern.test(national)) return null;
  } catch {
    return null;
  }
  return `+${calling}${national}`;
}

async function fetchCountries(): Promise<CountryOption[]> {
  try {
    const response = await fetch("/api/public/countries", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { countries?: CountryOption[] };
    return Array.isArray(payload.countries) ? payload.countries : [];
  } catch {
    return [];
  }
}

type FieldErrors = Partial<Record<"name" | "mobile" | "password" | "code" | "address", string>>;

const initialState: FormState = {
  countryCode: "",
  name: "",
  mobile: "",
  password: "",
  provinceId: "",
  districtId: "",
  municipalityId: "",
  wardId: "",
  wardNumber: "",
  village: "",
  state: "",
  districtName: "",
  consent: false,
  code: "",
};

async function fetchRegions(level: string, parentId?: string): Promise<RegionOption[]> {
  const query = new URLSearchParams({ level });
  if (parentId) query.set("parent_id", parentId);

  try {
    const response = await fetch(`/api/public/regions?${query.toString()}`, {
      headers: { Accept: "application/json" },
      cache: "force-cache",
    });

    if (!response.ok) return [];

    const payload = (await response.json()) as { regions?: RegionOption[] };

    return Array.isArray(payload.regions) ? payload.regions : [];
  } catch {
    return [];
  }
}

export function RegisterForm({ requireOtp = false }: { requireOtp?: boolean }) {
  const { t, locale } = useTranslation();
  const router = useRouter();

  const steps = requireOtp ? FULL_STEPS : NO_OTP_STEPS;
  const lastStep = steps.length - 1;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);

  const [provinces, setProvinces] = useState<RegionOption[]>([]);
  const [districts, setDistricts] = useState<RegionOption[]>([]);
  const [municipalities, setMunicipalities] = useState<RegionOption[]>([]);
  const [wards, setWards] = useState<RegionOption[]>([]);
  const [countries, setCountries] = useState<CountryOption[]>([]);

  useEffect(() => {
    void fetchRegions("province").then(setProvinces);
    void fetchCountries().then((list) => {
      setCountries(list);
      if (list.length > 0) {
        const preferred = list.find((c) => c.is_default) ?? list[0];
        setForm((current) => (current.countryCode ? current : { ...current, countryCode: preferred.code }));
      }
    });
  }, []);

  const selectedCountry = useMemo(
    () => countries.find((country) => country.code === form.countryCode) ?? countries[0] ?? null,
    [countries, form.countryCode],
  );
  const isNepal = selectedCountry?.code === "NP";

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (expiresIn <= 0) return;

    const timer = window.setTimeout(() => setExpiresIn((value) => Math.max(0, value - 1)), 1000);

    return () => window.clearTimeout(timer);
  }, [expiresIn]);

  const update = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key === "provinceId" || key === "districtId" || key === "municipalityId" || key === "wardId" || key === "village" || key === "state" || key === "districtName" || key === "countryCode" ? "address" : key]: undefined }));
  }, []);

  const regionLabel = useCallback(
    (region: RegionOption) => (locale === "ne" ? region.name_ne : region.name_en ?? region.name_ne),
    [locale],
  );

  async function changeProvince(value: string) {
    update("provinceId", value);
    setForm((current) => ({ ...current, districtId: "", municipalityId: "", wardId: "", wardNumber: "" }));
    setDistricts([]);
    setMunicipalities([]);
    setWards([]);

    if (value) setDistricts(await fetchRegions("district", value));
  }

  async function changeDistrict(value: string) {
    update("districtId", value);
    setForm((current) => ({ ...current, municipalityId: "", wardId: "", wardNumber: "" }));
    setMunicipalities([]);
    setWards([]);

    if (value) setMunicipalities(await fetchRegions("municipality", value));
  }

  async function changeMunicipality(value: string) {
    update("municipalityId", value);
    setForm((current) => ({ ...current, wardId: "", wardNumber: "" }));
    setWards([]);

    if (value) setWards(await fetchRegions("ward", value));
  }

  const normalizedMobile = useMemo(
    () => normalizeMobileForCountry(form.mobile, selectedCountry) ?? (isNepal ? normalizeNepalMobile(form.mobile) : null),
    [form.mobile, selectedCountry, isNepal],
  );

  const sendCode = useCallback(async () => {
    if (sendingCode || cooldown > 0 || !normalizedMobile) return;

    setSendingCode(true);
    try {
      await postAuth("/api/auth/otp/request", {
        mobile: normalizedMobile,
        purpose: "register",
      });
      setCodeSent(true);
      setCooldown(60);
      setExpiresIn(OTP_EXPIRY_SECONDS);
      setFormError(null);
    } catch (error) {
      setFormError(
        error instanceof AuthClientError
          ? error.status === 429
            ? "auth.error.rateLimited"
            : error.message
          : "register.error.generic",
      );
    } finally {
      setSendingCode(false);
    }
  }, [cooldown, normalizedMobile, sendingCode]);

  function translateFieldError(value: string | undefined): string | undefined {
    if (!value) return undefined;
    return value.startsWith("register.") || value.startsWith("auth.")
      ? t(value as TranslationKey)
      : value;
  }

  function validateStep(current: number): boolean {
    const next: FieldErrors = {};

    if (current === 0) {
      if (form.name.trim().length < 2) next.name = "register.error.name";
      if (!normalizedMobile) next.mobile = "register.error.mobile";
      if (form.password.length < 8) {
        next.password = "register.error.passwordLength";
      }
    }

    if (current === 1) {
      if (isNepal) {
        if (!form.provinceId || !form.districtId || !form.municipalityId) {
          next.address = "register.error.address";
        } else if (!form.consent) {
          next.address = "register.error.consent";
        }
      } else if (!form.state.trim()) {
        next.address = "register.error.address";
      } else if (!form.consent) {
        next.address = "register.error.consent";
      }
    }

    if (requireOtp && current === 2 && !OTP_PATTERN.test(form.code.trim())) {
      next.code = "register.error.code";
    }

    setErrors(next);

    return Object.keys(next).length === 0;
  }

  async function goNext() {
    if (!validateStep(step)) return;

    if (requireOtp && step === 1) {
      setStep(2);
      await sendCode();
      return;
    }

    setStep((value) => Math.min(value + 1, lastStep));
  }

  async function submit() {
    if (!validateStep(lastStep)) return;

    setSubmitting(true);
    setFormError(null);

    try {
      await postAuth<AuthResponse>("/api/auth/register", {
        name: form.name.trim(),
        country_code: selectedCountry?.code,
        mobile: normalizedMobile,
        ...(requireOtp ? { code: form.code.trim() } : {}),
        password: form.password,
        terms_accepted: form.consent,
        preferred_language: locale,
        address: isNepal
          ? {
              province_id: Number(form.provinceId),
              district_id: Number(form.districtId),
              municipality_id: Number(form.municipalityId),
              ...(form.wardId ? { ward_id: Number(form.wardId) } : {}),
              ...(form.wardNumber ? { ward_number: Number(form.wardNumber) } : {}),
              ...(form.village.trim() ? { village: form.village.trim() } : {}),
            }
          : {
              state: form.state.trim(),
              ...(form.districtName.trim() ? { district_name: form.districtName.trim() } : {}),
              ...(form.village.trim() ? { village: form.village.trim() } : {}),
            },
      });

      resetBrowserQueryClient();
      router.replace("/register/status");
    } catch (error) {
      if (error instanceof AuthClientError) {
        const mobileError = error.errors?.mobile?.[0] ?? "";
        const codeError = error.errors?.code?.[0] ?? "";
        const passwordError = error.errors?.password?.[0] ?? "";

        if (error.status === 422 && mobileError.toLowerCase().includes("taken")) {
          setFormError("register.error.duplicate");
          setStep(0);
        } else if (error.errors?.mobile) {
          setErrors({ mobile: "register.error.mobile" });
          setStep(0);
        } else if (passwordError) {
          setErrors({ password: "register.error.passwordLength" });
          setStep(0);
        } else if (codeError && requireOtp) {
          setErrors({ code: "register.error.code" });
        } else if (error.errors?.terms_accepted) {
          setErrors({ address: "register.error.consent" });
          setStep(1);
        } else if (error.errors?.["address.district_id"] || error.errors?.address) {
          setErrors({ address: "register.error.address" });
          setStep(1);
        } else {
          setFormError(mobileError || codeError || "register.error.generic");
        }
      } else {
        setFormError("register.error.generic");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <Card className="fade-up order-2 border border-line bg-surface p-5 sm:p-7 lg:order-1">
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("register.title")}</h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            {requireOtp ? t("register.description") : t("register.descriptionNoOtp")}
          </p>

          <ol className="mt-5 flex items-center gap-2" aria-label={t("register.title")}>
            {steps.map((key, index) => {
              const state = index === step ? "current" : index < step ? "done" : "todo";

              return (
                <li key={key} className="flex flex-1 items-center gap-2">
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                      state === "current" && "bg-brand-600 text-white",
                      state === "done" && "bg-brand-100 text-brand-800",
                      state === "todo" && "bg-canvas text-subtle",
                    )}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    {state === "done" ? <CheckCircle2 className="size-3.5" /> : index + 1}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[11px] font-medium",
                      state === "todo" ? "text-subtle" : "text-ink",
                    )}
                  >
                    {t(key)}
                  </span>
                </li>
              );
            })}
          </ol>

          {formError && (
            <Alert tone="danger" className="mt-4">
              {formError.startsWith("register.") || formError.startsWith("auth.")
                ? t(formError as TranslationKey)
                : formError}
            </Alert>
          )}

          <form
            className="mt-5 space-y-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (step === lastStep) void submit();
              else void goNext();
            }}
          >
            {step === 0 && (
              <>
                {countries.length > 0 && (
                  <FormField label={locale === "ne" ? "देश" : "Country"} htmlFor="reg-country" required>
                    <select
                      id="reg-country"
                      value={form.countryCode}
                      onChange={(event) => update("countryCode", event.target.value)}
                      className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm"
                      required
                    >
                      {countries.map((country) => (
                        <option key={country.code} value={country.code}>
                          {locale === "ne" ? country.name_ne : country.name_en} ({country.calling_code})
                        </option>
                      ))}
                    </select>
                  </FormField>
                )}

                <FormField
                  label={t("register.name")}
                  htmlFor="reg-name"
                  error={translateFieldError(errors.name)}
                  required
                >
                  <Input
                    id="reg-name"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder={t("register.name.placeholder")}
                    autoComplete="name"
                    invalid={Boolean(errors.name)}
                    required
                  />
                </FormField>

                <FormField
                  label={t("register.mobile")}
                  htmlFor="reg-mobile"
                  required
                  hint={selectedCountry ? `${selectedCountry.calling_code} · ${locale === "ne" ? "देश अनुसार मोबाइल नम्बर" : "Mobile number for the selected country"}` : t("register.mobile.help")}
                  error={translateFieldError(errors.mobile)}
                >
                  <div className="flex items-stretch gap-2">
                    {selectedCountry && (
                      <span className="inline-flex shrink-0 items-center rounded-control border border-line bg-canvas px-3 text-sm font-semibold text-ink">
                        <CountryFlag
                          code={selectedCountry.code}
                          label={locale === "ne" ? selectedCountry.name_ne : selectedCountry.name_en}
                          className="mr-1.5"
                        />
                        {selectedCountry.calling_code}
                      </span>
                    )}
                    <Input
                      id="reg-mobile"
                      value={form.mobile}
                      onChange={(event) => update("mobile", event.target.value)}
                      placeholder={selectedCountry?.code === "IN" ? "9876543210" : "9812345678"}
                      inputMode="tel"
                      autoComplete="tel"
                      invalid={Boolean(errors.mobile)}
                      required
                    />
                  </div>
                </FormField>

                <FormField
                  label={t("register.passwordRequired")}
                  htmlFor="reg-password"
                  hint={t("register.passwordRequired.help")}
                  error={translateFieldError(errors.password)}
                  required
                >
                  <PasswordInput
                    id="reg-password"
                    value={form.password}
                    onChange={(event) => update("password", event.target.value)}
                    autoComplete="new-password"
                    showLabel={t("auth.password.show")}
                    hideLabel={t("auth.password.hide")}
                    minLength={8}
                    maxLength={72}
                    invalid={Boolean(errors.password)}
                    required
                  />
                </FormField>
              </>
            )}

            {step === 1 && !isNepal && (
              <>
                <FormField label={locale === "ne" ? "राज्य / प्रदेश" : "State"} htmlFor="reg-state" required>
                  <Input
                    id="reg-state"
                    value={form.state}
                    onChange={(event) => update("state", event.target.value)}
                    maxLength={150}
                    required
                  />
                </FormField>
                <FormField label={locale === "ne" ? "जिल्ला" : "District"} htmlFor="reg-district-name">
                  <Input
                    id="reg-district-name"
                    value={form.districtName}
                    onChange={(event) => update("districtName", event.target.value)}
                    maxLength={150}
                  />
                </FormField>
                <FormField label={t("register.village")} htmlFor="reg-village-intl">
                  <Input
                    id="reg-village-intl"
                    value={form.village}
                    onChange={(event) => update("village", event.target.value)}
                    maxLength={150}
                  />
                </FormField>
                {errors.address && (
                  <p className="text-xs font-medium text-rose-600">
                    {translateFieldError(errors.address)}
                  </p>
                )}
                <label className="flex items-start gap-2.5 rounded-control border border-line bg-canvas/40 p-3 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    className="mt-0.5 size-4 accent-brand-600"
                    required
                  />
                  <span>{t("register.consent")}</span>
                </label>
              </>
            )}

            {step === 1 && isNepal && (
              <>
                <FormField label={t("register.province")} htmlFor="reg-province" required>
                  <select
                    id="reg-province"
                    value={form.provinceId}
                    onChange={(event) => void changeProvince(event.target.value)}
                    className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm"
                    required
                  >
                    <option value="">{t("register.select")}</option>
                    {provinces.map((region) => (
                      <option key={region.id} value={region.id}>
                        {regionLabel(region)}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("register.district")} htmlFor="reg-district" required>
                    <select
                      id="reg-district"
                      value={form.districtId}
                      onChange={(event) => void changeDistrict(event.target.value)}
                      disabled={!form.provinceId}
                      className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm disabled:opacity-60"
                      required
                    >
                      <option value="">{t("register.select")}</option>
                      {districts.map((region) => (
                        <option key={region.id} value={region.id}>
                          {regionLabel(region)}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label={t("register.municipality")} htmlFor="reg-municipality" required>
                    <select
                      id="reg-municipality"
                      value={form.municipalityId}
                      onChange={(event) => void changeMunicipality(event.target.value)}
                      disabled={!form.districtId}
                      className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm disabled:opacity-60"
                      required
                    >
                      <option value="">{t("register.select")}</option>
                      {municipalities.map((region) => (
                        <option key={region.id} value={region.id}>
                          {regionLabel(region)}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label={t("register.ward")} htmlFor="reg-ward">
                    {wards.length > 0 ? (
                      <select
                        id="reg-ward"
                        value={form.wardId}
                        onChange={(event) => update("wardId", event.target.value)}
                        disabled={!form.municipalityId}
                        className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm disabled:opacity-60"
                      >
                        <option value="">{t("register.select")}</option>
                        {wards.map((region) => (
                          <option key={region.id} value={region.id}>
                            {regionLabel(region)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        id="reg-ward"
                        value={form.wardNumber}
                        onChange={(event) => update("wardNumber", event.target.value)}
                        disabled={!form.municipalityId}
                        className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm disabled:opacity-60"
                      >
                        <option value="">{t("register.select")}</option>
                        {Array.from({ length: 35 }, (_, index) => index + 1).map((num) => (
                          <option key={num} value={num}>
                            {locale === "ne" ? `वडा ${num}` : `Ward ${num}`}
                          </option>
                        ))}
                      </select>
                    )}
                  </FormField>

                  <FormField label={t("register.village")} htmlFor="reg-village">
                    <Input
                      id="reg-village"
                      value={form.village}
                      onChange={(event) => update("village", event.target.value)}
                      maxLength={150}
                    />
                  </FormField>
                </div>

                {errors.address && (
                  <p className="text-xs font-medium text-rose-600">
                    {translateFieldError(errors.address)}
                  </p>
                )}

                <label className="flex items-start gap-2.5 rounded-control border border-line bg-canvas/40 p-3 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    className="mt-0.5 size-4 accent-brand-600"
                    required
                  />
                  <span>{t("register.consent")}</span>
                </label>
              </>
            )}

            {requireOtp && step === 2 && (
              <>
                <p className="rounded-control bg-brand-50 px-3 py-2 text-xs text-brand-900">
                  {codeSent ? t("register.code.sent") : t("register.mobile.help")}
                </p>

                {codeSent && (
                  <p
                    className={cn(
                      "text-xs font-medium",
                      expiresIn > 0 ? "text-muted" : "text-rose-600",
                    )}
                  >
                    {expiresIn > 0
                      ? `${t("register.code.expiresIn")} ${formatCountdown(expiresIn)}`
                      : t("register.code.expired")}
                  </p>
                )}

                <FormField
                  label={t("register.code")}
                  htmlFor="reg-code"
                  required
                  error={translateFieldError(errors.code)}
                >
                  <Input
                    id="reg-code"
                    value={form.code}
                    onChange={(event) => update("code", event.target.value.replace(/[^0-9]/g, ""))}
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    className="text-center text-lg tracking-[0.4em]"
                    invalid={Boolean(errors.code)}
                    required
                  />
                </FormField>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void sendCode()}
                  loading={sendingCode}
                  disabled={cooldown > 0}
                >
                  {cooldown > 0
                    ? `${t("register.code.resend")} (${cooldown})`
                    : codeSent
                      ? t("register.code.resend")
                      : t("register.code.send")}
                </Button>

                <p className="text-xs text-muted">{t("register.mobile")}: {normalizedMobile}</p>
              </>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {step > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep((value) => Math.max(value - 1, 0))}
                  disabled={submitting}
                >
                  <ChevronLeft className="mr-1 size-4" />
                  {t("register.back")}
                </Button>
              ) : (
                <Link href="/" className="text-xs text-muted hover:text-ink">
                  {t("common.backToHome")}
                </Link>
              )}

              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    {t("register.submitting")}
                  </>
                ) : step === lastStep ? (
                  t("register.submit")
                ) : (
                  <>
                    {t("register.next")}
                    <ChevronRight className="ml-1 size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>

          <p className="mt-5 border-t border-line pt-4 text-center text-xs text-muted">
            {t("register.alreadyRegistered")}{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              {t("nav.login")}
            </Link>
          </p>
        </Card>

        <div className="order-1 space-y-4 lg:order-2">
          <figure className="mx-auto max-w-md overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            <Image
              src="/images/nepal-dairy-shed.jpg"
              alt={t("public.hero.alt")}
              width={1280}
              height={960}
              priority
              sizes="(max-width: 1024px) 92vw, 448px"
              className="aspect-[4/3] h-auto w-full object-cover"
            />
            <figcaption className="border-t border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
              <p className="font-semibold text-ink">{t("public.photo.caption")}</p>
              <p className="mt-1">{t("public.support.text")}</p>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}
