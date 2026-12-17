"use client";

import { Bell, Mail, MessageSquare, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";

import type {
  AdminNotificationChannels,
  AdminNotificationTemplates,
} from "./types";

type Language = "ne" | "en";
type Channel = keyof AdminNotificationChannels;
type PreviewMode = "all" | Channel;

const SAMPLE_PREVIEW_VARS: Record<string, string> = {
  code: "••••••",
  otp: "••••••",
  action: "verification",
  minutes: "5",
  user_name: "Ram Bahadur Thapa",
  farmer_name: "राम बहादुर थापा",
  farmer_code: "FMR-2026-0014",
  mobile: "+9779841000000",
  plan: "Gold Annual",
  plan_name: "Gold Annual",
  starts_at: "2026-12-17",
  expires_at: "2027-12-17",
  days_left: "7",
  amount: "6,000.00",
  currency: "NPR",
  reference: "FDX-QR-8821",
  animal: "Gauri (ANM-01)",
  animal_tag: "ANM-01",
  vaccine: "FMD Booster",
  vaccine_name: "FMD Booster",
  due_date: "2026-12-24",
  activity: "Expected Calving",
  event_type: "Expected Calving",
  expected_date: "2026-12-24",
  farm_name: "Mero Kisan Dairy Farm",
  veterinarian: "Dr. Sita Adhikari",
  vet_name: "Dr. Sita Adhikari",
  appointment_code: "VET-2026-0102",
  appointment_date: "2026-12-24 10:30",
  date: "2026-12-24",
  time: "10:30",
  slot: "10:30 AM",
  status: "confirmed",
  reason: "",
  ticket_number: "TKT-2026-0042",
  subject: "Winter feed ration guidance",
  staff_name: "Bikash Gurung",
  from: "2026-12-01",
  to: "2026-12-15",
  period: "2026-12-01 – 2026-12-15",
  milk: "215 L",
  milk_liters: "215 L",
  sales: "15,050",
  milk_sales: "NPR 15,050",
  feed: "90 kg",
  supplements: "2",
  vaccinations: "1",
  appointments: "1",
  title: "Winter Livestock Advisory",
  message: "Keep clean warm water available for lactating cattle.",
  company_name: "FEEDAX – MERO KISAN",
};

export function getSampleVarsForLanguage(language?: Language): Record<string, string> {
  if (language === "en") {
    return {
      ...SAMPLE_PREVIEW_VARS,
      farmer_name: "Ram Bahadur Thapa",
    };
  }
  return SAMPLE_PREVIEW_VARS;
}

export function renderPreviewText(
  raw: string | null | undefined,
  language?: Language,
): string {
  if (!raw?.trim()) return "—";
  const variables = getSampleVarsForLanguage(language);
  return raw
    .trim()
    .replace(
      /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g,
      (match, double: string | undefined, single: string | undefined) =>
        variables[double ?? single ?? ""] ?? match,
    );
}

const GSM_BASIC = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXTENSION = "^{}\\[~]|€\f";

export function estimateSmsMetrics(text: string): {
  length: number;
  encoding: "GSM-7" | "Unicode";
  segments: number;
} {
  const clean = text === "—" ? "" : text;
  const length = Array.from(clean).length;
  if (length === 0) {
    return { length: 0, encoding: "GSM-7", segments: 0 };
  }
  let septets = 0;
  for (const character of clean) {
    if (GSM_BASIC.includes(character)) {
      septets += 1;
    } else if (GSM_EXTENSION.includes(character)) {
      septets += 2;
    } else {
      const segments = clean.length <= 70 ? 1 : Math.ceil(clean.length / 67);
      return { length, encoding: "Unicode", segments };
    }
  }
  return { length, encoding: "GSM-7", segments: septets <= 160 ? 1 : Math.ceil(septets / 153) };
}

function extractUsedPlaceholders(templates: AdminNotificationTemplates): string[] {
  const rawJoined = [
    templates.in_app.title_ne,
    templates.in_app.title_en,
    templates.in_app.body_ne,
    templates.in_app.body_en,
    templates.email.subject_ne,
    templates.email.subject_en,
    templates.email.body_ne,
    templates.email.body_en,
    templates.sms.body_ne,
    templates.sms.body_en,
  ]
    .filter(Boolean)
    .join(" ");

  const found = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}|\{\s*([a-zA-Z0-9_]+)\s*\}/g;
  let match: RegExpExecArray | null = regex.exec(rawJoined);
  while (match !== null) {
    const key = match[1] ?? match[2];
    if (key) found.add(key);
    match = regex.exec(rawJoined);
  }
  return Array.from(found);
}

const CHANNELS: readonly Channel[] = ["in_app", "email", "sms"];

export function AutomationMessagePreview({
  templates,
  channels: enabledChannels,
  locale,
  live = false,
  defaultMode,
}: {
  templates: AdminNotificationTemplates;
  channels: AdminNotificationChannels;
  locale: Language;
  live?: boolean;
  defaultMode?: PreviewMode;
}) {
  const [language, setLanguage] = useState<Language>(locale);
  const [mode, setMode] = useState<PreviewMode>(() => {
    if (defaultMode) return defaultMode;
    if (!live) return "all";
    return CHANNELS.find((item) => enabledChannels[item]) ?? "in_app";
  });

  const isNe = locale === "ne";

  const usedPlaceholders = useMemo(
    () => extractUsedPlaceholders(templates),
    [templates],
  );
  const sampleVars = useMemo(() => getSampleVarsForLanguage(language), [language]);

  const inAppTitleRaw =
    language === "en"
      ? templates.in_app.title_en || templates.in_app.title_ne
      : templates.in_app.title_ne || templates.in_app.title_en;
  const inAppBodyRaw =
    language === "en"
      ? templates.in_app.body_en || templates.in_app.body_ne
      : templates.in_app.body_ne || templates.in_app.body_en;

  const emailSubjectRaw =
    language === "en"
      ? templates.email.subject_en || templates.email.subject_ne
      : templates.email.subject_ne || templates.email.subject_en;
  const emailBodyRaw =
    language === "en"
      ? templates.email.body_en || templates.email.body_ne
      : templates.email.body_ne || templates.email.body_en;

  const smsBodyRaw =
    language === "en"
      ? templates.sms.body_en || templates.sms.body_ne
      : templates.sms.body_ne || templates.sms.body_en;

  const renderedSms = smsBodyRaw?.trim()
    ? renderPreviewText(smsBodyRaw, language)
    : "";
  const smsMetrics = estimateSmsMetrics(renderedSms);

  const visibleChannels: readonly Channel[] =
    mode === "all" ? CHANNELS : [mode];

  return (
    <section
      aria-label={isNe ? "सन्देश पूर्वावलोकन" : "Message preview"}
      className="space-y-3.5 rounded-xl border border-line bg-canvas/60 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-700" aria-hidden="true" />
            <h3 className="text-sm font-bold text-ink">
              {live
                ? isNe
                  ? "प्रत्यक्ष सन्देश पूर्वावलोकन"
                  : "Live Multi-Channel Message Preview"
                : isNe
                  ? "सन्देश पूर्वावलोकन"
                  : "Multi-Channel Message Preview"}
            </h3>
          </div>
          <p className="text-xs text-muted">
            {isNe
              ? "पूर्वावलोकनमा नमूना प्राप्तकर्ता र घटनाका विवरण प्रयोग गरिन्छ।"
              : "Preview uses sample recipient and event details."}
          </p>
        </div>

        {/* Language Segmented Toggle */}
        <div
          role="group"
          aria-label={isNe ? "पूर्वावलोकन भाषा" : "Preview language"}
          className="inline-flex self-start rounded-lg border border-brand-800 bg-surface p-0.5 sm:self-auto"
        >
          {(
            [
              { id: "ne", label: "नेपाली" },
              { id: "en", label: "English" },
            ] as const
          ).map((opt) => {
            const active = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setLanguage(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  active
                    ? "bg-brand-800 text-white"
                    : "text-brand-800 hover:bg-brand-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Channel Filter Pills */}
      <div
        role="group"
        aria-label={isNe ? "पूर्वावलोकन च्यानल" : "Preview channel"}
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-pressed={mode === "all"}
          onClick={() => setMode("all")}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
            mode === "all"
              ? "border-brand-800 bg-brand-800 text-white"
              : "border-line bg-surface text-ink hover:bg-canvas"
          }`}
        >
          {isNe ? "सबै च्यानल (३)" : "All Channels (3)"}
        </button>

        {(
          [
            {
              key: "in_app" as const,
              label: isNe ? "इन-एप (In-App)" : "In-App",
              Icon: Bell,
            },
            {
              key: "email" as const,
              label: isNe ? "इमेल (Email)" : "Email",
              Icon: Mail,
            },
            {
              key: "sms" as const,
              label: "SMS",
              Icon: MessageSquare,
            },
          ] as const
        ).map(({ key, label, Icon }) => {
          const selected = mode === key;
          const isChannelOn = enabledChannels[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              onClick={() => setMode(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? "border-brand-800 bg-brand-800 text-white"
                  : "border-line bg-surface text-ink hover:bg-canvas"
              }`}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{label}</span>
              <span
                aria-hidden="true"
                title={isChannelOn ? "Enabled" : "Disabled"}
                className={`size-2 rounded-full ${
                  isChannelOn
                    ? selected
                      ? "bg-emerald-300"
                      : "bg-emerald-600"
                    : "bg-line-strong"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Rendered Channel Cards */}
      <div
        aria-live="polite"
        className={
          visibleChannels.length > 1
            ? "grid gap-3 lg:grid-cols-2"
            : "space-y-3"
        }
      >
        {visibleChannels.includes("in_app") && (
          <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-3.5 shadow-2xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Bell className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ink">
                      {isNe ? "इन-एप सूचना" : "In-App Notification"}
                    </p>
                    <p className="text-[11px] text-muted">
                      FEEDAX – MERO KISAN · {isNe ? "अहिले भर्खरै" : "Just now"}
                    </p>
                  </div>
                </div>
                <Badge tone={enabledChannels.in_app ? "success" : "neutral"}>
                  {enabledChannels.in_app
                    ? isNe
                      ? "सक्रिय"
                      : "Active"
                    : isNe
                      ? "बन्द"
                      : "Off"}
                </Badge>
              </div>

              <div className="space-y-1 rounded-lg border border-brand-100 bg-brand-50/35 p-3">
                <p className="break-words text-sm font-bold text-ink">
                  {inAppTitleRaw?.trim()
                    ? renderPreviewText(inAppTitleRaw, language)
                    : isNe
                      ? "शीर्षक खाली छ"
                      : "No notification title"}
                </p>
                <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-ink/85">
                  {inAppBodyRaw?.trim()
                    ? renderPreviewText(inAppBodyRaw, language)
                    : isNe
                      ? "यो टेम्प्लेटमा इन-एप सन्देश लेखिएको छैन।"
                      : "No in-app notification body configured."}
                </p>
              </div>
            </div>
          </div>
        )}

        {visibleChannels.includes("sms") && (
          <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-3.5 shadow-2xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <MessageSquare className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ink">
                      {isNe ? "मोबाइल SMS सन्देश" : "Mobile SMS Message"}
                    </p>
                    <p className="text-[11px] text-muted">
                      Sender: FEEDAX · To: +9779841000000
                    </p>
                  </div>
                </div>
                <Badge tone={enabledChannels.sms ? "success" : "neutral"}>
                  {enabledChannels.sms
                    ? isNe
                      ? "सक्रिय"
                      : "Active"
                    : isNe
                      ? "बन्द"
                      : "Off"}
                </Badge>
              </div>

              <div className="rounded-2xl rounded-tl-sm border border-line bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-ink">
                <p className="whitespace-pre-wrap break-words">
                  {renderedSms ||
                    (isNe
                      ? "यो टेम्प्लेटमा SMS सन्देश लेखिएको छैन।"
                      : "No SMS message text configured.")}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2 text-[11px] text-muted">
              <span>
                {smsMetrics.length} {isNe ? "अक्षर" : "chars"} · {smsMetrics.encoding}
              </span>
              <span className="font-semibold text-ink">
                {smsMetrics.segments}{" "}
                {smsMetrics.segments === 1
                  ? isNe
                    ? "SMS सेग्मेन्ट"
                    : "SMS segment"
                  : isNe
                    ? "SMS सेग्मेन्टहरू"
                    : "SMS segments"}
              </span>
            </div>
          </div>
        )}

        {visibleChannels.includes("email") && (
          <div
            className={`rounded-xl border border-line bg-surface p-3.5 shadow-2xs ${
              visibleChannels.length > 1 ? "lg:col-span-2" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Mail className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-ink">
                    {isNe ? "इमेल सन्देश" : "Email Message"}
                  </p>
                  <p className="text-[11px] text-muted">
                    From: FEEDAX – MERO KISAN · To: ram.farmer@example.com
                  </p>
                </div>
              </div>
              <Badge tone={enabledChannels.email ? "success" : "neutral"}>
                {enabledChannels.email
                  ? isNe
                    ? "सक्रिय"
                    : "Active"
                  : isNe
                    ? "बन्द"
                    : "Off"}
              </Badge>
            </div>

            <div className="mt-2.5 space-y-2">
              <div className="rounded-lg border border-line/80 bg-canvas/70 px-3 py-2 text-xs">
                <span className="font-semibold text-muted">
                  {isNe ? "विषय:" : "Subject:"}{" "}
                </span>
                <span className="font-bold text-ink">
                  {emailSubjectRaw?.trim()
                    ? renderPreviewText(emailSubjectRaw, language)
                    : isNe
                      ? "इमेल विषय खाली छ"
                      : "No email subject configured"}
                </span>
              </div>
              <div className="rounded-lg border border-line/70 bg-surface p-3 text-xs leading-relaxed text-ink">
                <p className="whitespace-pre-wrap break-words">
                  {emailBodyRaw?.trim()
                    ? renderPreviewText(emailBodyRaw, language)
                    : isNe
                      ? "यो टेम्प्लेटमा इमेल सन्देश लेखिएको छैन।"
                      : "No email message body configured."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sample Variable Resolution Strip */}
      {usedPlaceholders.length > 0 && (
        <div className="border-t border-line/80 pt-2.5">
          <p className="text-[11px] font-semibold text-muted">
            {isNe
              ? "पूर्वावलोकनमा प्रयोग गरिएका नमूना मानहरू:"
              : "Sample placeholder values applied in preview:"}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {usedPlaceholders.map((key) => (
              <span
                key={key}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px]"
              >
                <code className="font-mono font-semibold text-brand-800">
                  {`{{${key}}}`}
                </code>
                <span className="text-muted">→</span>
                <span className="font-medium text-ink">
                  {sampleVars[key] ?? `{{${key}}}`}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
