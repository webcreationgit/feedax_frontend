"use client";

import { CheckCircle2, Clock, Info, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/use-translation";
import { postAuth } from "@/lib/auth/client";
import type { TranslationKey } from "@/lib/i18n";
import { formatBusinessDate } from "@/lib/i18n/format";

import type { RegistrationStatus } from "@/features/registration/types";

const STATUS_META: Record<
  RegistrationStatus["status"],
  { key: TranslationKey; tone: string; Icon: typeof Clock }
> = {
  pending: {
    key: "public.status.pending",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
    Icon: Clock,
  },
  active: {
    key: "public.status.active",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2,
  },
  suspended: {
    key: "public.status.suspended",
    tone: "border-rose-200 bg-rose-50 text-rose-900",
    Icon: XCircle,
  },
  inactive: {
    key: "public.status.suspended",
    tone: "border-rose-200 bg-rose-50 text-rose-900",
    Icon: XCircle,
  },
  closed: {
    key: "public.status.closed",
    tone: "border-rose-200 bg-rose-50 text-rose-900",
    Icon: XCircle,
  },
};

export function RegistrationStatusView({
  status,
  mobile,
}: {
  status: RegistrationStatus | null;
  mobile?: string;
}) {
  const { t, locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState<"send" | "verify" | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  async function handleSendOtp() {
    if (!mobile) return;
    setOtpBusy("send");
    setOtpError(null);
    setOtpMessage(null);
    try {
      await postAuth("/api/auth/otp/request", { mobile, purpose: "login" });
      setOtpSent(true);
      setOtpMessage(isNe ? "तपाईंको मोबाइलमा प्रमाणीकरण कोड पठाइयो।" : "Verification code sent to your mobile.");
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setOtpBusy(null);
    }
  }

  async function handleVerifyOtp() {
    if (!mobile || otpCode.trim().length !== 6) return;
    setOtpBusy("verify");
    setOtpError(null);
    try {
      await postAuth("/api/auth/otp/verify", { mobile, code: otpCode.trim() });
      router.replace("/farmer");
      router.refresh();
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Invalid or expired verification code.");
    } finally {
      setOtpBusy(null);
    }
  }

  if (status === null) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <Card className="border border-line bg-surface p-6 text-center">
          <p className="text-sm text-muted">{t("public.status.none")}</p>
          <Link href="/register" className={buttonStyles({ className: "mt-4" })}>
            {t("public.registerCta")}
          </Link>
        </Card>
      </div>
    );
  }

  const needsManualVerification = status.manual_mobile_verification_pending &&
    (status.status === "active" || status.status === "pending");
  const showStatus = needsManualVerification ? "pending" : status.status;
  const meta = STATUS_META[showStatus];
  const { Icon } = meta;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 lg:py-14">
      <Card className="fade-up border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className={`grid size-14 place-items-center rounded-full border ${meta.tone}`}>
            <Icon className="size-7" aria-hidden="true" />
          </span>

          <h1 className="mt-4 text-xl font-bold text-ink sm:text-2xl">
            {t("public.status.title")}
          </h1>

          <p className="mt-1 text-sm font-semibold text-ink">{t(meta.key)}</p>

          <p className="mt-2 max-w-md text-xs leading-relaxed text-muted sm:text-sm">
            {needsManualVerification
              ? t("verify.manualMobilePending")
              : showStatus === "active"
              ? t("public.status.approvedText")
              : showStatus === "pending"
                ? t("public.status.pendingText")
                : t("public.status.rejectedText")}
          </p>
        </div>

        <dl className="mt-6 grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-subtle">
              {t("public.status.reference")}
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-ink">{status.farmer_code}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-subtle">
              {t("register.name")}
            </dt>
            <dd className="mt-0.5 text-sm text-ink">{status.full_name}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-subtle">
              {t("public.status.submitted")}
            </dt>
            <dd className="mt-0.5 text-sm text-ink">
              {status.submitted_at
                ? formatBusinessDate(status.submitted_at, locale)
                : t("admin.value.notSet")}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-subtle">
              {t("public.status.reviewed")}
            </dt>
            <dd className="mt-0.5 text-sm text-ink">
              {status.reviewed_at
                ? formatBusinessDate(status.reviewed_at, locale)
                : t("admin.value.notSet")}
            </dd>
          </div>

          {status.reason && (
            <div className="sm:col-span-2">
              <dt className="text-[11px] uppercase tracking-wide text-subtle">
                {t("public.status.reason")}
              </dt>
              <dd className="mt-0.5 text-sm text-ink">{status.reason}</dd>
            </div>
          )}
        </dl>

        {status.status === "pending" && !needsManualVerification && mobile && (
          <div className="mt-5 space-y-3 rounded-control border border-brand-200 bg-brand-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">
                {isNe ? "OTP बाट मोबाइल प्रमाणित गर्नुहोस्" : "Verify Mobile via OTP"}
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={otpBusy === "send"}
                disabled={otpBusy !== null}
                onClick={() => void handleSendOtp()}
              >
                {otpSent ? t("register.code.resend") : t("register.code.send")}
              </Button>
            </div>
            {otpError && <Alert tone="danger">{otpError}</Alert>}
            {otpMessage && <Alert tone="success">{otpMessage}</Alert>}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder={isNe ? "६ अंकको कोड" : "6-digit code"}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              <Button
                type="button"
                loading={otpBusy === "verify"}
                disabled={otpBusy !== null || otpCode.trim().length !== 6}
                onClick={() => void handleVerifyOtp()}
                className="shrink-0"
              >
                {isNe ? "प्रमाणित गर्नुहोस्" : "Verify & Continue"}
              </Button>
            </div>
          </div>
        )}

        {status.status === "pending" && (
          <div className="mt-4 flex items-start gap-2 rounded-control border border-line bg-surface p-3 text-xs text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="font-semibold text-ink">{t("public.status.next")}: </span>
              {t("public.status.nextPending")}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {showStatus === "active" ? (
            <Link href="/farmer" className={buttonStyles({ className: "w-full sm:w-auto" })}>
              {t("public.status.openPanel")}
            </Link>
          ) : (
            <Link
              href="/"
              className={buttonStyles({
                variant: "secondary",
                className: "w-full sm:w-auto",
              })}
            >
              {t("common.backToHome")}
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
