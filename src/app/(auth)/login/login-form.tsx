"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Logo } from "@/components/common/logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import { AuthClientError, postAuth } from "@/lib/auth/client";
import type { AuthResponse } from "@/lib/auth/types";
import type { TranslationKey } from "@/lib/i18n";
import { resetBrowserQueryClient } from "@/lib/query/query-client";
import { CountryFlag } from "@/components/common/country-flag";

type LoginStep = "credentials" | "mobileOtp" | "twoFactor";
type FieldName = "mobile" | "password" | "code";
type FieldErrors = Partial<Record<FieldName, TranslationKey>>;

const OTP_PATTERN = /^[0-9]{6}$/;
const OTP_EXPIRY_SECONDS = 300;

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

interface LoginCountryOption {
  code: string;
  name_en: string;
  name_ne: string;
  calling_code: string;
  flag_emoji?: string | null;
  mobile_regex: string;
  is_default: boolean;
}

const FALLBACK_LOGIN_COUNTRIES: LoginCountryOption[] = [
  {
    code: "NP",
    name_en: "Nepal",
    name_ne: "नेपाल",
    calling_code: "+977",
    flag_emoji: "🇳🇵",
    mobile_regex: "9[6-9][0-9]{8}",
    is_default: true,
  },
  {
    code: "IN",
    name_en: "India",
    name_ne: "भारत",
    calling_code: "+91",
    flag_emoji: "🇮🇳",
    mobile_regex: "[6-9][0-9]{9}",
    is_default: false,
  },
];

function normalizeLoginMobile(raw: string, country: LoginCountryOption | null): string | null {
  const cleaned = raw.trim().replace(/[\s\-()]+/g, "");
  if (!cleaned) return null;

  // Allow existing users from deactivated countries to sign in with full E.164 (+91..., +977...).
  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  if (!country) return null;
  const calling = country.calling_code.replace(/^\+/, "");
  let national = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
  if (national.startsWith(calling)) national = national.slice(calling.length);
  national = national.replace(/^0+/, "");

  try {
    const pattern = new RegExp(`^${country.mobile_regex}$`);
    if (!pattern.test(national)) return null;
  } catch {
    if (!/^[0-9]{8,12}$/.test(national)) return null;
  }

  return `+${calling}${national}`;
}

interface LoginFormProps {
  nextPath: string | null;
  expired: boolean;
}

interface ErrorView {
  form?: TranslationKey;
  fields?: FieldErrors;
}

function mapAuthError(
  error: unknown,
  context: "password" | "otp" | "twoFactor",
): ErrorView {
  if (!(error instanceof AuthClientError)) {
    return { form: "auth.error.network" };
  }

  if (error.errors?.request) return { form: "auth.error.csrf" };
  if (error.errors?.account?.includes("manual_verification_pending")) {
    return { form: "verify.manualMobilePending" };
  }
  if (error.errors?.account) return { form: "auth.error.inactive" };
  if (error.errors?.delivery) return { form: "auth.error.otpDelivery" };

  if (error.status === 429) return { form: "auth.error.rateLimited" };
  if (error.status === 0 || error.status >= 500) {
    return { form: "auth.error.network" };
  }

  if (error.status === 422) {
    if (error.errors?.challenge_token) {
      return { form: "auth.error.challengeExpired" };
    }

    if (error.errors?.code) {
      return { fields: { code: "auth.error.codeInvalid" } };
    }

    if (context === "password" && (error.errors?.mobile || error.errors?.password)) {
      return { form: "auth.error.invalidCredentials" };
    }

    if (error.errors?.mobile) {
      return { fields: { mobile: "auth.error.mobileInvalid" } };
    }

    return { form: "auth.error.generic" };
  }

  if (error.status === 403) return { form: "auth.error.forbidden" };

  return { form: "auth.error.generic" };
}

export function LoginForm({ nextPath, expired }: LoginFormProps) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();

  const [countries, setCountries] = useState<LoginCountryOption[]>(FALLBACK_LOGIN_COUNTRIES);
  const [countryCode, setCountryCode] = useState("NP");
  const [step, setStep] = useState<LoginStep>("credentials");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<TranslationKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<TranslationKey | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/public/countries", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((res) => (res.ok ? (res.json() as Promise<{ countries?: LoginCountryOption[] }>) : null))
      .then((payload) => {
        if (!active || !payload || !Array.isArray(payload.countries) || payload.countries.length === 0) return;
        setCountries(payload.countries);
        const def = payload.countries.find((c) => c.is_default) ?? payload.countries[0];
        if (def) setCountryCode(def.code);
      })
      .catch(() => {
        // Keep safe defaults when public countries lookup fails temporarily.
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedCountry =
    countries.find((c) => c.code === countryCode) ?? countries[0] ?? FALLBACK_LOGIN_COUNTRIES[0];

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(
      () => setCooldown((value) => Math.max(0, value - 1)),
      1_000,
    );

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (expiresIn <= 0) return;

    const timer = window.setTimeout(
      () => setExpiresIn((value) => Math.max(0, value - 1)),
      1_000,
    );

    return () => window.clearTimeout(timer);
  }, [expiresIn]);

  const errorText = (key: TranslationKey | undefined) => (key ? t(key) : undefined);

  function clearMessages() {
    setFormError(null);
    setFieldErrors({});
    setSuccessMessage(null);
  }

  function applyError(error: unknown, context: "password" | "otp" | "twoFactor") {
    const view = mapAuthError(error, context);

    setFormError(view.form ?? null);
    setFieldErrors(view.fields ?? {});

    if (error instanceof AuthClientError && error.retryAfterSeconds) {
      setCooldown(error.retryAfterSeconds);
    }
  }

  function handleAuthResult(result: AuthResponse) {
    if (result.status === "two_factor_required") {
      setChallengeToken(result.challengeToken);
      setStep("twoFactor");
      setCode("");
      setRecoveryMode(false);
      clearMessages();
      return;
    }

    // A different person may sign in on this device; never reuse the
    // previous account's cached queries.
    resetBrowserQueryClient();
    router.replace(result.redirectTo);
    router.refresh();
  }

  async function submitPassword(normalizedMobile: string) {
    const result = await postAuth<AuthResponse>("/api/auth/login", {
      mobile: normalizedMobile,
      password,
      next: nextPath,
    });

    handleAuthResult(result);
  }

  async function requestOtp(normalizedMobile: string) {
    if (cooldown > 0) return;

    await postAuth("/api/auth/otp/request", { mobile: normalizedMobile, password });

    setOtpSent(true);
    setCode("");
    setCooldown(60);
    setExpiresIn(OTP_EXPIRY_SECONDS);
    setSuccessMessage("auth.otp.sent");
  }

  async function submitOtp(normalizedMobile: string) {
    const result = await postAuth<AuthResponse>("/api/auth/otp/verify", {
      mobile: normalizedMobile,
      code: code.trim(),
      password,
      next: nextPath,
    });

    handleAuthResult(result);
  }

  async function submitTwoFactor() {
    if (!challengeToken) {
      setFormError("auth.error.challengeExpired");
      return;
    }

    const value = code.trim();

    const result = await postAuth<AuthResponse>("/api/auth/2fa/challenge", {
      challengeToken,
      ...(recoveryMode ? { recoveryCode: value } : { code: value }),
      next: nextPath,
    });

    handleAuthResult(result);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) return;

    clearMessages();

    const normalizedMobile = normalizeLoginMobile(mobile, selectedCountry);

    if (step === "credentials" && !normalizedMobile) {
      setFieldErrors({ mobile: "auth.error.mobileInvalid" });
      return;
    }

    if (step === "credentials" && !password) {
      setFieldErrors({ password: "auth.error.passwordRequired" });
      return;
    }

    if (
      step === "mobileOtp" &&
      otpSent &&
      !OTP_PATTERN.test(code.trim())
    ) {
      setFieldErrors({
        code: code.trim() ? "auth.error.codeInvalid" : "auth.error.codeRequired",
      });
      return;
    }

    if (step === "twoFactor" && !code.trim()) {
      setFieldErrors({ code: "auth.error.codeRequired" });
      return;
    }

    setPending(true);

    try {
      if (step === "twoFactor") {
        await submitTwoFactor();
      } else if (step === "credentials" && normalizedMobile) {
        await submitPassword(normalizedMobile);
      } else if (!otpSent && normalizedMobile) {
        await requestOtp(normalizedMobile);
      } else if (normalizedMobile) {
        await submitOtp(normalizedMobile);
      }
    } catch (error) {
      if (step === "credentials" && error instanceof AuthClientError &&
        error.errors?.account?.includes("mobile_unverified")) {
        setStep("mobileOtp");
      } else {
        applyError(error, step === "twoFactor" ? "twoFactor" : step === "credentials" ? "password" : "otp");
      }
    } finally {
      setPending(false);
    }
  }

  function backToCredentials() {
    setStep("credentials");
    setChallengeToken(null);
    setCode("");
    setRecoveryMode(false);
    setOtpSent(false);
    setCooldown(0);
    setExpiresIn(0);
    setPassword("");
    clearMessages();
  }

  const isTwoFactor = step === "twoFactor";
  const isMobileVerification = step === "mobileOtp";
  const title = isTwoFactor
    ? t("auth.2fa.title")
    : isMobileVerification ? t("auth.mobileVerification.title") : t("auth.title");
  const description = isTwoFactor
    ? t("auth.2fa.description")
    : isMobileVerification ? t("auth.mobileVerification.description") : t("auth.descriptionNoOtp");

  return (
    <div className="w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-surface shadow-sm lg:grid lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col justify-center bg-surface p-6 sm:p-10 lg:p-12">
        <div className="mb-6">
          <Logo large />
        </div>

        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          {t("auth.welcome")}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>

        {expired && !isTwoFactor && (
          <Alert tone="warning" className="mt-4">
            {t("auth.session.expired")}
          </Alert>
        )}

        <form className="mt-6 space-y-4" method="post" onSubmit={handleSubmit} noValidate>
          {formError && <Alert tone="danger" title={t(formError)} />}
          {successMessage && <Alert tone="success">{t(successMessage)}</Alert>}

          {isTwoFactor ? (
            <>
              <FormField
                label={t("auth.2fa.codeLabel")}
                htmlFor="login-2fa-code"
                hint={t("auth.2fa.codeHint")}
                error={errorText(fieldErrors.code)}
                required
              >
                <Input
                  id="login-2fa-code"
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  autoComplete="one-time-code"
                  inputMode={recoveryMode ? "text" : "numeric"}
                  autoCapitalize={recoveryMode ? "characters" : "off"}
                  maxLength={recoveryMode ? 40 : 6}
                  dir="ltr"
                  disabled={pending}
                  invalid={Boolean(fieldErrors.code)}
                  required
                />
              </FormField>

              <Button type="submit" loading={pending} className="h-11 w-full text-sm font-semibold">
                {t("auth.2fa.submit")}
              </Button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setRecoveryMode((current) => !current);
                    setCode("");
                    setFieldErrors({});
                  }}
                  className="font-semibold text-brand-700 hover:underline disabled:opacity-50"
                >
                  {t(recoveryMode ? "auth.2fa.useTotp" : "auth.2fa.useRecovery")}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={backToCredentials}
                  className="font-semibold text-muted hover:text-ink disabled:opacity-50"
                >
                  {t("auth.2fa.back")}
                </button>
              </div>
            </>
          ) : isMobileVerification ? (
            <>
              {otpSent && (
                <FormField
                  label={t("auth.otp.codeLabel")}
                  htmlFor="login-otp-code"
                  hint={t("auth.otp.codeHint")}
                  error={errorText(fieldErrors.code)}
                  required
                >
                  <Input
                    id="login-otp-code"
                    name="code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    maxLength={6}
                    dir="ltr"
                    disabled={pending}
                    invalid={Boolean(fieldErrors.code)}
                    required
                  />
                </FormField>
              )}
              {otpSent && (
                <p
                  className={`text-xs font-medium ${expiresIn > 0 ? "text-muted" : "text-rose-600"}`}
                >
                  {expiresIn > 0
                    ? `${t("auth.otp.expiresIn")} ${formatCountdown(expiresIn)}`
                    : t("auth.otp.expired")}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" loading={pending} disabled={!otpSent && cooldown > 0} className="h-11 flex-1">
                  {otpSent ? t("auth.otp.verify") : t("auth.otp.send")}
                </Button>
                {otpSent && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending || cooldown > 0}
                    onClick={() => {
                      const normalized = normalizeLoginMobile(mobile, selectedCountry);
                      if (!normalized) return;
                      clearMessages();
                      setPending(true);
                      requestOtp(normalized)
                        .catch((error) => applyError(error, "otp"))
                        .finally(() => setPending(false));
                    }}
                  >
                    {cooldown > 0 ? `${t("auth.otp.resendIn")} ${cooldown}s` : t("auth.otp.resend")}
                  </Button>
                )}
              </div>
              <button type="button" disabled={pending} onClick={backToCredentials} className="text-xs font-semibold text-brand-700 hover:underline">
                {t("auth.2fa.back")}
              </button>
            </>
          ) : (
            <>
              {countries.length > 1 && (
                <FormField
                  label={isNe ? "देश" : "Country"}
                  htmlFor="login-country"
                >
                  <Select
                    id="login-country"
                    value={selectedCountry?.code ?? "NP"}
                    disabled={pending}
                    onChange={(event) => {
                      setCountryCode(event.target.value);
                      setFieldErrors({});
                    }}
                  >
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {isNe ? country.name_ne : country.name_en} ({country.calling_code})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField
                label={t("auth.mobile.label")}
                htmlFor="login-mobile"
                hint={
                  selectedCountry?.code === "IN"
                    ? isNe
                      ? "१० अङ्कको भारतीय मोबाइल नम्बर लेख्नुहोस्"
                      : "Enter your 10-digit Indian mobile number"
                    : t("auth.mobile.hint")
                }
                error={errorText(fieldErrors.mobile)}
                required
              >
                <div className="flex items-stretch gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex shrink-0 items-center rounded-xl border border-line bg-canvas px-3 text-sm font-semibold text-ink"
                  >
                    <CountryFlag
                      code={selectedCountry?.code}
                      label={selectedCountry ? (isNe ? selectedCountry.name_ne : selectedCountry.name_en) : "Nepal"}
                      className="mr-1.5"
                    />
                    {selectedCountry?.calling_code ?? "+977"}
                  </span>
                  <Input
                    id="login-mobile"
                    name="mobile"
                    type="tel"
                    value={mobile}
                    onChange={(event) => setMobile(event.target.value)}
                    autoComplete="tel"
                    inputMode="tel"
                    dir="ltr"
                    placeholder={selectedCountry?.code === "IN" ? "9876543210" : t("auth.mobile.placeholder")}
                    disabled={pending}
                    invalid={Boolean(fieldErrors.mobile)}
                    required
                  />
                </div>
              </FormField>

                <FormField
                  label={t("auth.password.label")}
                  htmlFor="login-password"
                  error={errorText(fieldErrors.password)}
                  required
                >
                  <PasswordInput
                    id="login-password"
                    name="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    showLabel={t("auth.password.show")}
                    hideLabel={t("auth.password.hide")}
                    disabled={pending}
                    invalid={Boolean(fieldErrors.password)}
                    required
                  />
                </FormField>
              <Button type="submit" loading={pending} className="h-11 w-full text-sm font-semibold">
                {t("auth.password.submit")}
              </Button>
            </>
          )}
        </form>

        <p className="mt-4 text-center text-xs">
          <Link href="/forgot-password" className="font-semibold text-brand-700 hover:underline">
            {isNe ? "पासवर्ड बिर्सनुभयो?" : "Forgot password?"}
          </Link>
        </p>
        <p className="mt-4 border-t border-line pt-5 text-center text-xs text-muted">
          {t("auth.newFarmer")}{" "}
          <Link href="/register" className="font-semibold text-brand-700 hover:underline">
            {t("public.registerCta")}
          </Link>
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#224D89] via-[#1b3f73] to-[#122a4d] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-20 size-72 rounded-full bg-[#38A810]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -bottom-20 size-80 rounded-full bg-white/10"
        />

        <div className="relative z-10 flex items-center justify-end">
          <div className="text-right">
            <p className="text-base font-bold tracking-wide text-white">FEEDAX – MERO KISAN</p>
            <p className="text-xs font-medium text-[#a6f4c5]">{t("app.tagline")}</p>
          </div>
        </div>

        <div className="relative z-10 my-6 overflow-hidden rounded-2xl bg-black/15 shadow-lg ring-1 ring-white/20">
          <Image
            src="/images/nepal-dairy-shed.jpg"
            alt={t("public.hero.alt")}
            width={1280}
            height={960}
            priority
            sizes="(max-width: 1024px) 0px, 460px"
            className="aspect-[16/10] w-full object-cover"
          />
        </div>

        <div className="relative z-10 text-center">
          <h2 className="text-2xl font-bold leading-snug tracking-tight text-white">
            {t("auth.panel.headline")}
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-200">
            {t("auth.panel.subtext")}
          </p>
        </div>
      </aside>
    </div>
  );
}
