"use client";

import { Check, Copy, Download, ExternalLink, Save, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";

import { PhotoUploadControl } from "@/components/common/photo-upload";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TabStrip } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { InfoHint, ShortTerm, Tooltip } from "@/components/ui/tooltip";
import type { AdminMeasurementUnit } from "@/features/admin/feed/types";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { formatCurrency, formatDateByCalendar, formatDateTime } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import {
  confirmTwoFactorAction,
  disableTwoFactorAction,
  enableTwoFactorAction,
  recordBackupSnapshotAction,
  updateSystemSettingsAction,
} from "./actions";
import type {
  SystemInfoData,
  SystemSettingsMap,
  SystemSettingsPayload,
} from "./types";

type SettingsTab =
  | "general"
  | "registration"
  | "feed_milk"
  | "loyalty"
  | "notifications_integrations"
  | "data_system";

const SETTINGS_TABS: readonly SettingsTab[] = [
  "general",
  "registration",
  "feed_milk",
  "loyalty",
  "notifications_integrations",
  "data_system",
];

function CheckboxRow({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-start gap-2.5 rounded-control border border-line bg-canvas/40 px-3 py-2.5 text-sm cursor-pointer">
      <input type="hidden" name={`${name}__present`} value="1" />
      <input
        type="checkbox"
        name={name}
        value="1"
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 rounded border-line accent-brand-600"
      />
      <span className="min-w-0">
        <span className="block font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function SystemSettingsView({
  initialSettings,
  systemInfo,
  units = [],
  apiHealthOk,
  twoFactorEnabled = false,
  initialTab = "",
}: {
  initialSettings: SystemSettingsMap;
  systemInfo: SystemInfoData;
  units?: AdminMeasurementUnit[];
  apiHealthOk: boolean;
  twoFactorEnabled?: boolean;
  initialTab?: string;
}) {
  const { t, locale, setLocale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const resolvedTab: SettingsTab = SETTINGS_TABS.includes(initialTab as SettingsTab)
    ? (initialTab as SettingsTab)
    : "general";
  const [tab, setTab] = useState<SettingsTab>(resolvedTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    if (SETTINGS_TABS.includes(initialTab as SettingsTab)) {
      setTab(initialTab as SettingsTab);
    }
  }
  const selectTab = (next: SettingsTab) => {
    setTab(next);
    // Every panel's data is already on the client, so a router navigation
    // would only buy a server round-trip. Keep the URL shareable by rewriting
    // it in place instead of re-rendering the page.
    window.history.replaceState(null, "", `/admin/settings?tab=${next}`);
  };
  const [settings, setSettings] = useState<SystemSettingsMap>(initialSettings);
  const [backupPending, startBackupTransition] = useTransition();

  const [tfaEnabled, setTfaEnabled] = useState(twoFactorEnabled);
  const [tfaPending, startTfaTransition] = useTransition();
  const [tfaSetup, setTfaSetup] = useState<{
    secret: string;
    otpauth_uri: string;
  } | null>(null);
  const [tfaCode, setTfaCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [showDisableTfa, setShowDisableTfa] = useState(false);
  const [disableCode, setDisableCode] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);

  const [saveState, saveAction, savePending] = useActionState<
    AdminActionResult<SystemSettingsPayload> | null,
    FormData
  >(async (prev, fd) => {
    const res = await updateSystemSettingsAction(prev, fd);
    if (res.success && res.data?.settings) {
      const next = res.data.settings;
      if (next.default_language !== settings.default_language) {
        setLocale(next.default_language);
      }
      setSettings(next);
      toast.success(
        isNe ? "सेटिङ सफलतापूर्वक सुरक्षित गरियो।" : res.message || "Settings saved.",
      );
    } else if (!res.success) {
      toast.error(res.message || "Failed to save settings.");
    }
    return res;
  }, null);

  const handleBackupSnapshot = () => {
    startBackupTransition(async () => {
      const res = await recordBackupSnapshotAction();
      if (res.success && res.data) {
        const lastAt = res.data.last_backup_at;
        if (typeof lastAt === "string") {
          setSettings((prev) => ({ ...prev, last_backup_at: lastAt }));
        }
        const blob = new Blob([JSON.stringify(res.data, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `feedax-backup-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success(
          isNe
            ? "ब्याकअप स्न्यापसट डाउनलोड गरियो।"
            : res.message || "Backup snapshot created.",
        );
      } else {
        toast.error(res.message || "Failed to create backup snapshot.");
      }
    });
  };

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(true);
      toast.success(`${label} copied.`);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      toast.error("Copy failed. Please select and copy manually.");
    }
  };

  const handleStartTwoFactor = () => {
    startTfaTransition(async () => {
      const res = await enableTwoFactorAction();
      if (res.success && res.data) {
        setTfaSetup(res.data);
        setRecoveryCodes(null);
        setTfaCode("");
        toast.info(
          isNe
            ? "प्रमाणीकरण एपमा कुञ्जी राख्नुहोस् र ६ अंकको कोड प्रविष्ट गर्नुहोस्।"
            : "Add the setup key to your authenticator app, then enter the 6-digit code.",
        );
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleConfirmTwoFactor = () => {
    if (tfaCode.trim().length !== 6) {
      toast.error(
        isNe ? "६ अंकको कोड प्रविष्ट गर्नुहोस्।" : "Please enter the 6-digit code.",
      );
      return;
    }
    startTfaTransition(async () => {
      const res = await confirmTwoFactorAction(tfaCode);
      if (res.success) {
        setTfaEnabled(true);
        setTfaSetup(null);
        setTfaCode("");
        setRecoveryCodes(res.data?.recovery_codes ?? []);
        toast.success(
          isNe
            ? "टु-फ्याक्टर सुरक्षा (2FA) सक्रिय भयो।"
            : "Two-factor authentication enabled.",
        );
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleDisableTwoFactor = () => {
    const trimmed = disableCode.trim();
    if (!trimmed) {
      toast.error(
        isNe
          ? "६ अंकको कोड वा रिकभरी कोड प्रविष्ट गर्नुहोस्।"
          : "Enter your 6-digit code or a recovery code.",
      );
      return;
    }
    const payload =
      /^\d{6}$/.test(trimmed) ? { code: trimmed } : { recovery_code: trimmed };

    startTfaTransition(async () => {
      const res = await disableTwoFactorAction(payload);
      if (res.success) {
        setTfaEnabled(false);
        setShowDisableTfa(false);
        setDisableCode("");
        setRecoveryCodes(null);
        toast.success(
          isNe
            ? "टु-फ्याक्टर सुरक्षा (2FA) बन्द गरियो।"
            : "Two-factor authentication disabled.",
        );
      } else {
        toast.error(res.message);
      }
    });
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold text-ink">
              {t("admin.settings.title")}
            </h1>
            <InfoHint
              text={
                isNe
                  ? "सम्पूर्ण प्रणालीका मुख्य सेटिङहरू यहाँबाट व्यवस्थापन गर्नुहोस्।"
                  : "Manage platform identity, language, registration IDs, feed, milk, and system controls."
              }
              position="bottom"
            />
          </div>
          <p className="text-xs text-muted">{t("admin.settings.description")}</p>
        </div>

        <span className="text-xs text-muted">
          {isNe ? "देश: नेपाल मात्र" : "Country: Nepal only"} ·{" "}
          <ShortTerm text="NPR" meaning="Nepalese Rupee (नेपाली रुपैयाँ)" /> ·{" "}
          Asia/Kathmandu
        </span>
      </div>

      <TabStrip
        ariaLabel={t("admin.settings.title")}
        variant="underline"
        items={
          [
            { id: "general", label: t("admin.settings.tabGeneral") },
            { id: "registration", label: t("admin.settings.tabRegistration") },
            { id: "feed_milk", label: t("admin.settings.tabFeedMilk") },
            { id: "loyalty", label: t("admin.settings.tabLoyalty") },
            {
              id: "notifications_integrations",
              label: t("admin.settings.tabNotifications"),
            },
            { id: "data_system", label: t("admin.settings.tabSystem") },
          ] as const
        }
        value={tab}
        onChange={selectTab}
        className="px-1"
      />

      {saveState && !saveState.success && (
        <Alert tone="danger">{saveState.message}</Alert>
      )}

      {tab === "general" && (
        <div className="space-y-4">
          <Card className="border border-line bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "कम्पनी लोगो र पहिचान" : "Company Logo & Identity"}
                </h2>
                <p className="text-xs text-muted">
                  {isNe
                    ? "कम्पनीको लोगो अपलोड गर्नुहोस् (JPG/PNG/WEBP, अधिकतम 2MB)।"
                    : "Upload your company logo (JPG, PNG, or WEBP up to 2MB)."}
                </p>
              </div>
              <PhotoUploadControl
                entity="settings"
                code="logo"
                hasPhoto={Boolean(settings.has_company_logo || settings.company_logo_path)}
                alt={settings.company_name}
                uploadLabel={isNe ? "लोगो परिवर्तन / अपलोड" : "Upload Logo"}
                onUploaded={() =>
                  setSettings((prev) => ({ ...prev, has_company_logo: true }))
                }
              />
            </div>

            <form action={saveAction} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField label={t("admin.settings.platform")} htmlFor="platform_name" required>
                  <Input
                    id="platform_name"
                    name="platform_name"
                    required
                    defaultValue={settings.platform_name}
                  />
                </FormField>

                <FormField
                  label={isNe ? "कम्पनीको नाम" : "Company Name"}
                  htmlFor="company_name"
                  required
                >
                  <Input
                    id="company_name"
                    name="company_name"
                    required
                    defaultValue={settings.company_name}
                  />
                </FormField>

                <FormField
                  label={isNe ? "सम्पर्क फोन" : "Contact Phone"}
                  htmlFor="company_phone"
                >
                  <Input
                    id="company_phone"
                    name="company_phone"
                    defaultValue={settings.company_phone ?? ""}
                  />
                </FormField>

                <FormField
                  label={isNe ? "सम्पर्क इमेल" : "Contact Email"}
                  htmlFor="company_email"
                >
                  <Input
                    id="company_email"
                    name="company_email"
                    type="email"
                    defaultValue={settings.company_email ?? ""}
                  />
                </FormField>

                <FormField
                  label={isNe ? "कम्पनी ठेगाना" : "Company Address"}
                  htmlFor="company_address"
                >
                  <Input
                    id="company_address"
                    name="company_address"
                    defaultValue={settings.company_address ?? ""}
                  />
                </FormField>

                <FormField
                  label={isNe ? "वेबसाइट URL" : "Website URL"}
                  htmlFor="company_website"
                >
                  <Input
                    id="company_website"
                    name="company_website"
                    type="url"
                    placeholder="https://feedax.com.np"
                    defaultValue={settings.company_website ?? ""}
                  />
                </FormField>

                <FormField label={t("admin.settings.timezone")} htmlFor="timezone">
                  <Input
                    id="timezone"
                    name="timezone"
                    readOnly
                    value="Asia/Kathmandu"
                  />
                </FormField>

                <FormField
                  label={isNe ? "मुद्रा" : "Currency"}
                  htmlFor="currency"
                >
                  <Input id="currency" name="currency" readOnly value="NPR" />
                </FormField>

                <div className="rounded-control border border-line bg-canvas/40 px-3 py-2 text-xs text-muted flex flex-col justify-center">
                  <span className="font-medium text-ink">
                    {isNe ? "मुद्रा र संख्या नमुना" : "Number & Currency Preview"}
                  </span>
                  <span>{formatCurrency(12500, locale)}</span>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <FormField
                    label={isNe ? "कम्पनी विवरण" : "Company Description"}
                    htmlFor="company_description"
                  >
                    <Textarea
                      id="company_description"
                      name="company_description"
                      rows={2}
                      defaultValue={settings.company_description ?? ""}
                    />
                  </FormField>
                </div>
              </div>

              <div className="border-t border-line pt-4 space-y-3">
                <h3 className="text-sm font-bold text-ink">
                  {isNe ? "भाषा र मिति प्रदर्शन" : "Language & Date Display"}
                </h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    label={t("admin.settings.language")}
                    htmlFor="default_language"
                    required
                  >
                    <Select
                      id="default_language"
                      name="default_language"
                      defaultValue={settings.default_language}
                    >
                      <option value="ne">नेपाली (Nepali — Primary)</option>
                      <option value="en">English</option>
                    </Select>
                  </FormField>

                  <FormField
                    label={
                      isNe
                        ? "नयाँ किसानको मुख्य भाषा"
                        : "Default New Farmer Language"
                    }
                    htmlFor="farmer_default_language"
                    required
                  >
                    <Select
                      id="farmer_default_language"
                      name="farmer_default_language"
                      defaultValue={settings.farmer_default_language}
                    >
                      <option value="ne">नेपाली (Nepali)</option>
                      <option value="en">English</option>
                    </Select>
                  </FormField>

                  <FormField
                    label={isNe ? "मिति पात्रो (BS / AD)" : "Date Display (BS / AD)"}
                    hint={
                      isNe
                        ? "बि.सं. (Bikram Sambat) वा ई.सं. (Gregorian) छान्नुहोस्"
                        : "Bikram Sambat (BS) and/or Gregorian (AD) display"
                    }
                    htmlFor="date_calendar"
                    required
                  >
                    <Select
                      id="date_calendar"
                      name="date_calendar"
                      defaultValue={settings.date_calendar}
                    >
                      <option value="both">
                        {isNe ? "दुवै (बि.सं. र ई.सं.)" : "Both (BS & AD)"}
                      </option>
                      <option value="bs">
                        {isNe ? "नेपाली (बि.सं.) मात्र" : "Nepali (BS) only"}
                      </option>
                      <option value="ad">
                        {isNe ? "अंग्रेजी (ई.सं.) मात्र" : "English (AD) only"}
                      </option>
                    </Select>
                  </FormField>
                </div>
                <p className="text-xs text-muted">
                  {isNe ? "आजको मिति नमुना:" : "Sample display:"}{" "}
                  <strong className="text-ink">
                    {formatDateByCalendar(todayIso, locale, settings.date_calendar)}
                  </strong>
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  loading={savePending}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  <Save className="mr-1.5 size-4" />
                  {t("admin.settings.save")}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {tab === "registration" && (
        <Card className="border border-line bg-surface p-5">
          <form action={saveAction} className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "किसान दर्ता सेटिङ" : "Farmer Registration Rules"}
                </h2>
                <Link
                  href="/admin/farmers"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                >
                  <span>{isNe ? "किसान सूची हेर्नुहोस्" : "Open Farmers"}</span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  label={isNe ? "किसान ID उपसर्ग" : "Farmer ID Prefix"}
                  htmlFor="farmer_id_prefix"
                  required
                >
                  <Input
                    id="farmer_id_prefix"
                    name="farmer_id_prefix"
                    required
                    maxLength={12}
                    defaultValue={settings.farmer_id_prefix}
                  />
                </FormField>

                <FormField
                  label={isNe ? "डिफल्ट किसान अवस्था" : "Default Farmer Status"}
                  htmlFor="farmer_default_status"
                  required
                >
                  <Select
                    id="farmer_default_status"
                    name="farmer_default_status"
                    defaultValue={settings.farmer_default_status}
                  >
                    <option value="pending">{isNe ? "विचाराधीन (Pending)" : "Pending"}</option>
                    <option value="active">{isNe ? "सक्रिय (Active)" : "Active"}</option>
                  </Select>
                </FormField>

                <div className="rounded-control border border-line bg-canvas/40 px-3 py-2 text-xs text-muted flex flex-col justify-center">
                  <span className="font-medium text-ink">
                    {isNe ? "किसान ID नमुना" : "Sample Farmer ID"}
                  </span>
                  <span className="font-mono">
                    {settings.farmer_id_prefix}-2026-AB12CD
                  </span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <CheckboxRow
                  name="farmer_auto_id"
                  label={
                    isNe
                      ? "स्वतः किसान ID बनाउनुहोस्"
                      : "Generate Farmer ID Automatically"
                  }
                  defaultChecked={settings.farmer_auto_id}
                />
                <CheckboxRow
                  name="farmer_require_mobile_verification"
                  label={
                    isNe
                      ? `मोबाइल OTP प्रमाणीकरण सक्षम गर्नुहोस् (${settings.farmer_require_mobile_verification ? "सक्षम" : "निष्क्रिय"})`
                      : `Enable Mobile OTP Verification (${settings.farmer_require_mobile_verification ? "Enabled" : "Disabled"})`
                  }
                  defaultChecked={settings.farmer_require_mobile_verification}
                />
                <CheckboxRow
                  name="farmer_require_email"
                  label={isNe ? "इमेल अनिवार्य गर्नुहोस्" : "Require Farmer Email"}
                  defaultChecked={settings.farmer_require_email}
                />
                <CheckboxRow
                  name="farmer_require_address"
                  label={isNe ? "ठेगाना अनिवार्य गर्नुहोस्" : "Require Farmer Address"}
                  defaultChecked={settings.farmer_require_address}
                />
              </div>
            </div>

            <div className="border-t border-line pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "फार्म र पशु सेटिङ" : "Farm, Animal & QR Settings"}
                </h2>
                <Link
                  href="/admin/animals/reference"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                >
                  <span>
                    {isNe
                      ? "पशु प्रकार र नस्ल व्यवस्थापन"
                      : "Manage Animal Types & Breeds"}
                  </span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  label={isNe ? "फार्म ID उपसर्ग" : "Farm ID Prefix"}
                  htmlFor="farm_id_prefix"
                  required
                >
                  <Input
                    id="farm_id_prefix"
                    name="farm_id_prefix"
                    required
                    maxLength={12}
                    defaultValue={settings.farm_id_prefix}
                  />
                </FormField>

                <FormField
                  label={isNe ? "पशु ID उपसर्ग" : "Animal ID Prefix"}
                  htmlFor="animal_id_prefix"
                  required
                >
                  <Input
                    id="animal_id_prefix"
                    name="animal_id_prefix"
                    required
                    maxLength={12}
                    defaultValue={settings.animal_id_prefix}
                  />
                </FormField>

                <FormField
                  label={isNe ? "डिफल्ट पशु अवस्था" : "Default Animal Status"}
                  htmlFor="animal_default_status"
                  required
                >
                  <Select
                    id="animal_default_status"
                    name="animal_default_status"
                    defaultValue={settings.animal_default_status}
                  >
                    <option value="active">{isNe ? "सक्रिय (Active)" : "Active"}</option>
                    <option value="inactive">{isNe ? "निष्क्रिय (Inactive)" : "Inactive"}</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "QR लेबल उपसर्ग" : "QR Label Prefix"}
                  hint={
                    isNe
                      ? "Quick Response (QR) पशु ट्याग उपसर्ग"
                      : "Prefix printed on scannable Quick Response animal tags"
                  }
                  htmlFor="qr_code_prefix"
                  required
                >
                  <Input
                    id="qr_code_prefix"
                    name="qr_code_prefix"
                    required
                    maxLength={12}
                    defaultValue={settings.qr_code_prefix}
                  />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <CheckboxRow
                  name="farm_auto_id"
                  label={isNe ? "स्वतः फार्म ID" : "Auto-Generate Farm IDs"}
                  defaultChecked={settings.farm_auto_id}
                />
                <CheckboxRow
                  name="animal_auto_id"
                  label={isNe ? "स्वतः पशु ID" : "Auto-Generate Animal IDs"}
                  defaultChecked={settings.animal_auto_id}
                />
                <CheckboxRow
                  name="animal_auto_issue_qr"
                  label={
                    isNe
                      ? "नयाँ पशु दर्तामा स्वतः QR बनाउनुहोस्"
                      : "Auto-Issue QR on Animal Creation"
                  }
                  defaultChecked={settings.animal_auto_issue_qr}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={savePending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Save className="mr-1.5 size-4" />
                {t("admin.settings.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "feed_milk" && (
        <Card className="border border-line bg-surface p-5">
          <form action={saveAction} className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "दाना र नाप सेटिङ" : "Feed & Measurement Defaults"}
                </h2>
                <Link
                  href="/admin/feed"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                >
                  <span>
                    {isNe
                      ? "एकाइ र दाना वर्ग व्यवस्थापन"
                      : "Manage Units & Feed Categories"}
                  </span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label={isNe ? "डिफल्ट नाप एकाइ" : "Default Measurement Unit"}
                  htmlFor="feed_default_unit_id"
                >
                  <Select
                    id="feed_default_unit_id"
                    name="feed_default_unit_id"
                    defaultValue={
                      settings.feed_default_unit_id
                        ? String(settings.feed_default_unit_id)
                        : ""
                    }
                  >
                    <option value="">{isNe ? "चयन नगरिएको" : "None (Ask user)"}</option>
                    {units.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {isNe ? u.unit_name_ne : u.unit_name_en} ({u.unit_symbol})
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "डिफल्ट दाना अवधि" : "Default Feed Period"}
                  htmlFor="feed_default_period"
                  required
                >
                  <Select
                    id="feed_default_period"
                    name="feed_default_period"
                    defaultValue={settings.feed_default_period}
                  >
                    <option value="per_feeding">
                      {isNe ? "प्रति पटक (Per Meal)" : "Per Meal"}
                    </option>
                    <option value="per_day">
                      {isNe ? "दैनिक कुल (Per Day)" : "Daily Total"}
                    </option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "दैनिक डिफल्ट पटक" : "Default Meals Per Day"}
                  htmlFor="feed_default_meals_per_day"
                  required
                >
                  <Input
                    id="feed_default_meals_per_day"
                    name="feed_default_meals_per_day"
                    type="number"
                    min={1}
                    max={10}
                    required
                    defaultValue={settings.feed_default_meals_per_day}
                  />
                </FormField>
              </div>

              <CheckboxRow
                name="feed_allow_custom_local"
                label={
                  isNe
                    ? "स्थानीय / घरमा बनेको दाना प्रविष्टि अनुमति दिनुहोस्"
                    : "Allow Custom / Local Feed Entries"
                }
                defaultChecked={settings.feed_allow_custom_local}
              />
            </div>

            <div className="border-t border-line pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "दूध उत्पादन सेटिङ" : "Milk Production Rules"}
                </h2>
                <Link
                  href="/admin/milk"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                >
                  <span>{isNe ? "दूध उत्पादन हेर्नुहोस्" : "Open Milk Module"}</span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  label={isNe ? "दूध एकाइ" : "Milk Unit"}
                  htmlFor="milk_default_unit_label"
                  required
                >
                  <Select
                    id="milk_default_unit_label"
                    name="milk_default_unit_label"
                    defaultValue={settings.milk_default_unit_label}
                  >
                    <option value="Litre">{isNe ? "लिटर (Litre)" : "Litre (L)"}</option>
                    <option value="Kg">{isNe ? "किलो (Kg)" : "Kg"}</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "Fat र SNF %" : "Fat & SNF %"}
                  hint={
                    isNe
                      ? "SNF: दूधमा फ्याट बाहेकका पोषक ठोस पदार्थ (Solids-Not-Fat)"
                      : "SNF = Solids-Not-Fat milk solids recording option"
                  }
                  htmlFor="milk_fat_snf_mode"
                  required
                >
                  <Select
                    id="milk_fat_snf_mode"
                    name="milk_fat_snf_mode"
                    defaultValue={settings.milk_fat_snf_mode}
                  >
                    <option value="optional">{isNe ? "ऐच्छिक (Optional)" : "Optional"}</option>
                    <option value="required">{isNe ? "अनिवार्य (Required)" : "Required"}</option>
                    <option value="hidden">{isNe ? "लुकाउनुहोस् (Hidden)" : "Hidden"}</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "डिफल्ट रिपोर्ट अवधि" : "Default Report Grouping"}
                  htmlFor="milk_default_reporting_period"
                  required
                >
                  <Select
                    id="milk_default_reporting_period"
                    name="milk_default_reporting_period"
                    defaultValue={settings.milk_default_reporting_period}
                  >
                    <option value="daily">{isNe ? "दैनिक" : "Daily"}</option>
                    <option value="weekly">{isNe ? "साप्ताहिक" : "Weekly"}</option>
                    <option value="15_day">{isNe ? "१५ दिने" : "15 Days"}</option>
                    <option value="monthly">{isNe ? "मासिक" : "Monthly"}</option>
                  </Select>
                </FormField>

                <FormField
                  label={
                    isNe
                      ? "कम दूध सीमा (लिटर/दिन)"
                      : "Low-Milk Alert Threshold (L/day)"
                  }
                  htmlFor="milk_low_production_threshold"
                  required
                >
                  <Input
                    id="milk_low_production_threshold"
                    name="milk_low_production_threshold"
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    required
                    defaultValue={settings.milk_low_production_threshold}
                  />
                </FormField>
              </div>

              <CheckboxRow
                name="milk_enable_other_session"
                label={
                  isNe
                    ? "बिहान र बेलुका बाहेक अन्य समय अनुमति दिनुहोस्"
                    : "Allow Extra / Other Session (Besides Morning & Evening)"
                }
                defaultChecked={settings.milk_enable_other_session}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={savePending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Save className="mr-1.5 size-4" />
                {t("admin.settings.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "loyalty" && (
        <Card className="border border-line bg-surface p-5">
          <form action={saveAction} className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">
                {isNe ? "लोयल्टी र सम्मान कार्यक्रम" : "Loyalty & Recognition Programme"}
              </h2>
              <Link
                href="/admin/loyalty"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
              >
                <span>
                  {isNe
                    ? "लोयल्टी तह र पुरस्कार व्यवस्थापन"
                    : "Manage Levels, Rewards & Stories"}
                </span>
                <ExternalLink className="size-3" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <CheckboxRow
                name="loyalty_enabled"
                label={isNe ? "लोयल्टी कार्यक्रम सक्रिय" : "Enable Loyalty Programme"}
                defaultChecked={settings.loyalty_enabled}
              />
              <CheckboxRow
                name="recognition_enabled"
                label={isNe ? "किसान सम्मान सक्रिय" : "Enable Farmer Recognition"}
                defaultChecked={settings.recognition_enabled}
              />
              <CheckboxRow
                name="reward_approval_required"
                label={
                  isNe
                    ? "पुरस्कार दिनुअघि एडमिन स्वीकृति"
                    : "Require Admin Approval for Rewards"
                }
                defaultChecked={settings.reward_approval_required}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Recognition Criteria (English)"
                htmlFor="recognition_criteria_en"
              >
                <Textarea
                  id="recognition_criteria_en"
                  name="recognition_criteria_en"
                  rows={3}
                  defaultValue={settings.recognition_criteria_en ?? ""}
                />
              </FormField>

              <FormField
                label="किसान सम्मान मापदण्ड (नेपाली)"
                htmlFor="recognition_criteria_ne"
              >
                <Textarea
                  id="recognition_criteria_ne"
                  name="recognition_criteria_ne"
                  rows={3}
                  defaultValue={settings.recognition_criteria_ne ?? ""}
                />
              </FormField>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={savePending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Save className="mr-1.5 size-4" />
                {t("admin.settings.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "notifications_integrations" && (
        <Card className="border border-line bg-surface p-5 space-y-5">
          <Alert tone="info">
            {isNe
              ? "सेटिङ कन्फिगरेसन मात्र सुरक्षित गरिन्छ। लाइभ एसएमएस पठाउने र बाह्य वेबसाइट सिंक सुविधा पछि थपिनेछ।"
              : "Configuration only: reminder templates, SMS gateway choices, and website API settings are saved here. Live SMS sending and external sync execution will be connected later."}
          </Alert>

          <form action={saveAction} className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-ink">
                {isNe ? "स्वचालित रिमाइन्डर सेटिङ" : "Reminder Rules & Templates"}
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 rounded-control border border-line p-3">
                  <CheckboxRow
                    name="vaccination_reminder_enabled"
                    label={isNe ? "खोप रिमाइन्डर" : "Vaccination Reminders"}
                    defaultChecked={settings.vaccination_reminder_enabled}
                  />
                  <FormField
                    label={isNe ? "कति दिन अगाडि" : "Days Before Due"}
                    htmlFor="vaccination_reminder_days"
                  >
                    <Input
                      id="vaccination_reminder_days"
                      name="vaccination_reminder_days"
                      type="number"
                      min={1}
                      max={60}
                      defaultValue={settings.vaccination_reminder_days}
                    />
                  </FormField>
                </div>

                <div className="space-y-2 rounded-control border border-line p-3">
                  <CheckboxRow
                    name="visit_reminder_enabled"
                    label={isNe ? "फार्म भ्रमण रिमाइन्डर" : "Farm Visit Reminders"}
                    defaultChecked={settings.visit_reminder_enabled}
                  />
                  <FormField
                    label={isNe ? "कति दिन अगाडि" : "Days Before Visit"}
                    htmlFor="visit_reminder_days"
                  >
                    <Input
                      id="visit_reminder_days"
                      name="visit_reminder_days"
                      type="number"
                      min={0}
                      max={30}
                      defaultValue={settings.visit_reminder_days}
                    />
                  </FormField>
                </div>

                <div className="space-y-2 rounded-control border border-line p-3">
                  <CheckboxRow
                    name="followup_reminder_enabled"
                    label={isNe ? "फलो-अप रिमाइन्डर" : "Follow-up Reminders"}
                    defaultChecked={settings.followup_reminder_enabled}
                  />
                  <FormField
                    label={isNe ? "कति दिन अगाडि" : "Days Before Follow-up"}
                    htmlFor="followup_reminder_days"
                  >
                    <Input
                      id="followup_reminder_days"
                      name="followup_reminder_days"
                      type="number"
                      min={0}
                      max={30}
                      defaultValue={settings.followup_reminder_days}
                    />
                  </FormField>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Vaccination Template (English)"
                  htmlFor="vaccination_template_en"
                >
                  <Input
                    id="vaccination_template_en"
                    name="vaccination_template_en"
                    defaultValue={settings.vaccination_template_en ?? ""}
                  />
                </FormField>
                <FormField
                  label="खोप सूचना टेम्प्लेट (नेपाली)"
                  htmlFor="vaccination_template_ne"
                >
                  <Input
                    id="vaccination_template_ne"
                    name="vaccination_template_ne"
                    defaultValue={settings.vaccination_template_ne ?? ""}
                  />
                </FormField>
                <FormField
                  label="Farm Visit Template (English)"
                  htmlFor="visit_template_en"
                >
                  <Input
                    id="visit_template_en"
                    name="visit_template_en"
                    defaultValue={settings.visit_template_en ?? ""}
                  />
                </FormField>
                <FormField
                  label="फार्म भ्रमण सूचना टेम्प्लेट (नेपाली)"
                  htmlFor="visit_template_ne"
                >
                  <Input
                    id="visit_template_ne"
                    name="visit_template_ne"
                    defaultValue={settings.visit_template_ne ?? ""}
                  />
                </FormField>
              </div>
            </div>

            <div className="border-t border-line pt-5 space-y-3">
              <h2 className="text-sm font-bold text-ink">
                <ShortTerm text="SMS" meaning="Short Message Service" /> &{" "}
                {isNe ? "एकीकरण कन्फिगरेसन" : "Integration Configuration (Planned)"}
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  label={isNe ? "एसएमएस प्रदायक" : "SMS Provider"}
                  htmlFor="sms_provider"
                >
                  <Select
                    id="sms_provider"
                    name="sms_provider"
                    defaultValue={settings.sms_provider}
                  >
                    <option value="disabled">{isNe ? "बन्द (Disabled)" : "Disabled"}</option>
                    <option value="log">{isNe ? "लग मात्र (Local Log)" : "Local Log Only"}</option>
                    <option value="sparrow_sms">Sparrow SMS (Nepal)</option>
                    <option value="twilio">Twilio</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "एसएमएस पठाउने नाम" : "SMS Sender ID"}
                  htmlFor="sms_sender_id"
                >
                  <Input
                    id="sms_sender_id"
                    name="sms_sender_id"
                    defaultValue={settings.sms_sender_id ?? ""}
                  />
                </FormField>

                <FormField
                  label={isNe ? "वेबसाइट API URL" : "Company Website API URL"}
                  htmlFor="website_api_url"
                >
                  <Input
                    id="website_api_url"
                    name="website_api_url"
                    type="url"
                    placeholder="https://feedax.com.np/api"
                    defaultValue={settings.website_api_url ?? ""}
                  />
                </FormField>

                <FormField
                  label={
                    isNe
                      ? "बाह्य लेखा प्रणाली नाम"
                      : "External Accounting System Reference"
                  }
                  htmlFor="external_accounting_system"
                >
                  <Input
                    id="external_accounting_system"
                    name="external_accounting_system"
                    defaultValue={settings.external_accounting_system ?? ""}
                  />
                </FormField>

                <CheckboxRow
                  name="website_integration_enabled"
                  label={isNe ? "वेबसाइट एकीकरण सक्षम" : "Enable Website Integration"}
                  defaultChecked={settings.website_integration_enabled}
                />

                <CheckboxRow
                  name="external_sync_enabled"
                  label={isNe ? "बाह्य सिंक सक्षम" : "Enable External Sync"}
                  defaultChecked={settings.external_sync_enabled}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={savePending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                <Save className="mr-1.5 size-4" />
                {t("admin.settings.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "data_system" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border border-line bg-surface p-4">
              <p className="text-xs text-muted">
                {isNe ? "संस्करण" : "App Version"}
              </p>
              <p className="mt-1 font-mono text-base font-bold text-ink">
                v{systemInfo.app_version}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <p className="text-xs text-muted">
                {isNe ? "API अवस्था" : "API Status"}
              </p>
              <p
                className={cn(
                  "mt-1 text-base font-bold",
                  apiHealthOk ? "text-brand-600" : "text-rose-600",
                )}
              >
                {apiHealthOk ? t("dashboard.api.online") : t("dashboard.api.offline")}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <p className="text-xs text-muted">Laravel / PHP</p>
              <p className="mt-1 font-mono text-sm font-semibold text-ink">
                {systemInfo.laravel_version} / {systemInfo.php_version}
              </p>
            </Card>
            <Card className="border border-line bg-surface p-4">
              <p className="text-xs text-muted">
                {isNe ? "अन्तिम ब्याकअप" : "Last Backup Snapshot"}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {settings.last_backup_at
                  ? formatDateTime(settings.last_backup_at, locale)
                  : isNe
                    ? "अहिलेसम्म छैन"
                    : "Not taken yet"}
              </p>
            </Card>
          </div>

          <Card className="border border-line bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-brand-50 text-brand-600">
                  <ShieldCheck className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-ink">
                      {isNe
                        ? "टु-फ्याक्टर प्रमाणीकरण (2FA)"
                        : "Two-Factor Authentication (2FA)"}
                    </h2>
                    <Badge tone={tfaEnabled ? "brand" : "warning"}>
                      {tfaEnabled
                        ? isNe
                          ? "सक्रिय (Enabled)"
                          : "Enabled"
                        : isNe
                          ? "निष्क्रिय (Not Enabled)"
                          : "Not Enabled"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {isNe
                      ? "एडमिन र सुपर एडमिन खाताका लागि Authenticator एपमार्फत अतिरिक्त सुरक्षा थप्नुहोस्।"
                      : "Protect your administrator account with a TOTP authenticator app (Google Authenticator, Authy, or 1Password)."}
                  </p>
                </div>
              </div>

              {!tfaEnabled && !tfaSetup && (
                <Button
                  type="button"
                  size="sm"
                  loading={tfaPending}
                  onClick={handleStartTwoFactor}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  {isNe ? "2FA सेटअप सुरु गर्नुहोस्" : "Enable 2FA"}
                </Button>
              )}

              {tfaEnabled && !showDisableTfa && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowDisableTfa(true)}
                >
                  {isNe ? "2FA बन्द गर्नुहोस्" : "Disable 2FA"}
                </Button>
              )}
            </div>

            {tfaSetup && !tfaEnabled && (
              <div className="space-y-4 rounded-control border border-line bg-canvas/50 p-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink">
                    {isNe
                      ? "चरण १: तलको Setup Key आफ्नो Authenticator एपमा प्रविष्ट गर्नुहोस्"
                      : "Step 1: Add this setup key to your authenticator app"}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded border border-line bg-surface px-3 py-1.5 font-mono text-xs font-semibold tracking-wider text-ink">
                      {tfaSetup.secret}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void handleCopyText(tfaSetup.secret, "Setup key")
                      }
                    >
                      {copiedKey ? (
                        <Check className="mr-1 size-3.5 text-brand-600" />
                      ) : (
                        <Copy className="mr-1 size-3.5" />
                      )}
                      {isNe ? "कपी गर्नुहोस्" : "Copy Key"}
                    </Button>
                    <a
                      href={tfaSetup.otpauth_uri}
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      {isNe ? "Authenticator एपमा खोल्नुहोस्" : "Open Authenticator App"}
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <FormField
                    label={
                      isNe
                        ? "चरण २: ६ अंकको प्रमाणीकरण कोड"
                        : "Step 2: 6-digit verification code"
                    }
                    htmlFor="tfa_confirm_code"
                    className="w-full sm:w-64"
                  >
                    <Input
                      id="tfa_confirm_code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      value={tfaCode}
                      onChange={(e) => setTfaCode(e.target.value)}
                    />
                  </FormField>
                  <Button
                    type="button"
                    size="sm"
                    loading={tfaPending}
                    onClick={handleConfirmTwoFactor}
                    className="bg-brand-600 text-white hover:bg-brand-700"
                  >
                    {isNe ? "पुष्टि गरी सक्रिय गर्नुहोस्" : "Confirm & Enable"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setTfaSetup(null);
                      setTfaCode("");
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            )}

            {recoveryCodes && recoveryCodes.length > 0 && (
              <div className="space-y-2 rounded-control border border-brand-200 bg-brand-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-brand-900">
                    {isNe
                      ? "यी रिकभरी कोडहरू सुरक्षित राख्नुहोस् (एक पटक मात्र देखाइन्छ)"
                      : "Save these single-use recovery codes (shown once)"}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void handleCopyText(recoveryCodes.join("\n"), "Recovery codes")
                    }
                  >
                    <Copy className="mr-1 size-3.5" />
                    {isNe ? "सबै कोड कपी गर्नुहोस्" : "Copy All Codes"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {recoveryCodes.map((code) => (
                    <code
                      key={code}
                      className="rounded border border-brand-200 bg-surface px-2.5 py-1 text-center font-mono text-xs font-semibold text-ink"
                    >
                      {code}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {tfaEnabled && showDisableTfa && (
              <div className="flex flex-wrap items-end gap-3 rounded-control border border-line bg-canvas/50 p-4">
                <FormField
                  label={
                    isNe
                      ? "६ अंकको कोड वा रिकभरी कोड"
                      : "6-digit code or recovery code"
                  }
                  htmlFor="tfa_disable_code"
                  className="w-full sm:w-72"
                >
                  <Input
                    id="tfa_disable_code"
                    type="text"
                    placeholder="123456"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                  />
                </FormField>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  loading={tfaPending}
                  onClick={handleDisableTwoFactor}
                >
                  {isNe ? "2FA बन्द पुष्टि गर्नुहोस्" : "Confirm Disable"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setShowDisableTfa(false);
                    setDisableCode("");
                  }}
                >
                  {t("common.cancel")}
                </Button>
              </div>
            )}
          </Card>

          <Card className="border border-line bg-surface p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  {isNe ? "डाटा ब्याकअप र निर्यात" : "Backup, Retention & Exports"}
                </h2>
                <p className="text-xs text-muted">
                  {isNe
                    ? "नियमित ब्याकअप तालिका र डाटा संरक्षण नियम व्यवस्थापन गर्नुहोस्।"
                    : "Configure backup schedules, retention window, or open full retention & CSV exports."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Tooltip content="Save a backup snapshot timestamp and download configuration summary">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={backupPending}
                    onClick={handleBackupSnapshot}
                  >
                    <Download className="mr-1.5 size-3.5" />
                    {isNe ? "ब्याकअप स्न्यापसट डाउनलोड" : "Download Backup Snapshot"}
                  </Button>
                </Tooltip>
                <Link
                  href="/admin/privacy"
                  className="inline-flex items-center gap-1 rounded-control border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-brand-600"
                >
                  <span>{isNe ? "डाटा संरक्षण नीति" : "Retention Policies"}</span>
                  <ExternalLink className="size-3" />
                </Link>
                <Link
                  href="/admin/reports"
                  className="inline-flex items-center gap-1 rounded-control border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-brand-600"
                >
                  <span>{isNe ? "CSV रिपोर्ट निर्यात" : "Data Exports"}</span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>
            </div>

            <form action={saveAction} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  label={isNe ? "ब्याकअप तालिका" : "Backup Schedule"}
                  htmlFor="backup_schedule"
                  required
                >
                  <Select
                    id="backup_schedule"
                    name="backup_schedule"
                    defaultValue={settings.backup_schedule}
                  >
                    <option value="daily">{isNe ? "दैनिक" : "Daily"}</option>
                    <option value="weekly">{isNe ? "साप्ताहिक" : "Weekly"}</option>
                    <option value="manual">{isNe ? "म्यानुअल मात्र" : "Manual Only"}</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "ब्याकअप राख्ने दिन" : "Backup Retention (Days)"}
                  htmlFor="backup_retention_days"
                  required
                >
                  <Input
                    id="backup_retention_days"
                    name="backup_retention_days"
                    type="number"
                    min={7}
                    max={3650}
                    required
                    defaultValue={settings.backup_retention_days}
                  />
                </FormField>

                <div className="flex items-end">
                  <CheckboxRow
                    name="maintenance_mode"
                    label={isNe ? "मर्मत मोड (Maintenance Mode)" : "Enable Maintenance Mode"}
                    defaultChecked={settings.maintenance_mode}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Maintenance Message (English)"
                  htmlFor="maintenance_message_en"
                >
                  <Input
                    id="maintenance_message_en"
                    name="maintenance_message_en"
                    defaultValue={settings.maintenance_message_en ?? ""}
                  />
                </FormField>
                <FormField
                  label="मर्मत सूचना सन्देश (नेपाली)"
                  htmlFor="maintenance_message_ne"
                >
                  <Input
                    id="maintenance_message_ne"
                    name="maintenance_message_ne"
                    defaultValue={settings.maintenance_message_ne ?? ""}
                  />
                </FormField>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  loading={savePending}
                  className="bg-brand-600 text-white hover:bg-brand-700"
                >
                  <Save className="mr-1.5 size-4" />
                  {t("admin.settings.save")}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
