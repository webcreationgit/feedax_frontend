"use client";

import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Eye,
  Mail,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  Save,
  Send,
  Settings2,
  ShieldAlert,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { TabStrip } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  generateFarmSmsReportsAction,
  retryFarmSmsReportAction,
} from "@/features/admin/feedback/actions";
import type { FarmSmsReportRow } from "@/features/admin/feedback/sms-reports-view";
import { updateSystemSettingsAction } from "@/features/admin/settings/actions";
import { useTranslation } from "@/hooks/use-translation";
import { formatDateTime } from "@/lib/i18n/format";

import {
  runNotificationScheduleNowAction,
  saveNotificationScheduleAction,
  saveNotificationTemplateAction,
  testNotificationPlatformAction,
  testNotificationTemplateAction,
  updateNotificationPlatformAction,
  updateNotificationRuleAction,
} from "./actions";
import { AutomationMessagePreview, renderPreviewText } from "./automation-message-preview";
import type {
  AdminNotificationChannels,
  AdminNotificationGroup,
  AdminNotificationRule,
  AdminNotificationTemplates,
  NotificationPlatformStatus,
  NotificationScheduleRow,
  NotificationSettingsBootstrap,
  NotificationTemplateRow,
  SmsPlatformConfig,
  EmailPlatformConfig,
} from "./types";

const mailerNames: Record<string, string> = {
  smtp: "SMTP",
  sendmail: "Sendmail",
  ses: "Amazon SES",
  postmark: "Postmark",
  resend: "Resend",
};

type NotificationSettingsTab = "platforms" | "templates" | "automation" | "schedule";

const SETTINGS_TABS: readonly NotificationSettingsTab[] = [
  "platforms",
  "templates",
  "automation",
  "schedule",
];

const TEMPLATE_CATEGORIES: Array<{ value: string; labelEn: string; labelNe: string }> = [
  { value: "otp", labelEn: "OTP & Verification", labelNe: "OTP र प्रमाणीकरण" },
  { value: "registration", labelEn: "Registration & Approval", labelNe: "दर्ता र स्वीकृति" },
  { value: "welcome", labelEn: "Welcome Messages", labelNe: "स्वागत सन्देश" },
  { value: "subscription", labelEn: "Subscriptions (Purchase/Renewal/Expiry)", labelNe: "सदस्यता योजना" },
  { value: "payment", labelEn: "Payment Confirmation", labelNe: "भुक्तानी पुष्टि" },
  { value: "health", labelEn: "Vaccination & Health", labelNe: "खोप र स्वास्थ्य" },
  { value: "reproduction", labelEn: "Reproductive Reminders", labelNe: "प्रजनन सम्झना" },
  { value: "veterinary", labelEn: "Veterinarian Appointments", labelNe: "पशु चिकित्सक भेटघाट" },
  { value: "report", labelEn: "15-Day Farm Activity Reports", labelNe: "१५-दिने फार्म रिपोर्ट" },
  { value: "support", labelEn: "Support Notifications", labelNe: "सहयोग टिकट सूचना" },
  { value: "broadcast", labelEn: "Broadcast Messages", labelNe: "प्रसारण सन्देश" },
];

const CHANNEL_PILLS: Array<{
  key: keyof AdminNotificationChannels;
  labelEn: string;
  labelNe: string;
  Icon: LucideIcon;
}> = [
  { key: "in_app", labelEn: "Internal", labelNe: "इन-एप", Icon: Bell },
  { key: "email", labelEn: "Email", labelNe: "इमेल", Icon: Mail },
  { key: "sms", labelEn: "SMS", labelNe: "SMS", Icon: MessageSquare },
];

function copyTemplates(templates: AdminNotificationTemplates): AdminNotificationTemplates {
  return {
    in_app: { ...templates.in_app },
    email: { ...templates.email },
    sms: { ...templates.sms },
  };
}

interface TemplateFormDraft {
  id: number | null;
  code: string;
  name: string;
  category: string;
  channels: Array<"in_app" | "sms" | "email">;
  title_ne: string;
  title_en: string;
  body_ne: string;
  body_en: string;
  email_subject_ne: string;
  email_subject_en: string;
  email_body_ne: string;
  email_body_en: string;
  variablesText: string;
  description: string;
  is_active: boolean;
  is_system: boolean;
}

interface ScheduleFormDraft {
  id: number | null;
  code: string;
  name: string;
  target_type: "automation" | "broadcast";
  automation_event: string;
  schedule_type: "one_time" | "recurring";
  run_at: string;
  time_of_day: string;
  recurrence_type: "daily" | "every_15_days" | "weekly" | "monthly";
  interval_days: string;
  reminder_offset_days: string;
  timezone: string;
  is_active: boolean;
}

export function NotificationSettingsView({
  initialData,
  initialTab = "",
  canManageRegistration = false,
  farmReports = [],
  farmReportSummary = null,
}: {
  initialData: NotificationSettingsBootstrap;
  initialTab?: string;
  canManageRegistration?: boolean;
  farmReports?: FarmSmsReportRow[];
  farmReportSummary?: { total: number; sent: number; failed: number } | null;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const resolvedTab: NotificationSettingsTab = SETTINGS_TABS.includes(
    initialTab as NotificationSettingsTab,
  )
    ? (initialTab as NotificationSettingsTab)
    : "platforms";

  const [tab, setTab] = useState<NotificationSettingsTab>(resolvedTab);
  const [platformState, setPlatformState] = useState<NotificationPlatformStatus>(
    initialData.platform,
  );
  const [templates, setTemplates] = useState<NotificationTemplateRow[]>(
    initialData.templates,
  );
  const [groups, setGroups] = useState<AdminNotificationGroup[]>(
    initialData.rule_groups,
  );
  const [schedules, setSchedules] = useState<NotificationScheduleRow[]>(
    initialData.schedules,
  );

  const selectTab = (next: NotificationSettingsTab) => {
    setTab(next);
    window.history.replaceState(
      null,
      "",
      next === "platforms"
        ? "/admin/settings/notifications"
        : `/admin/settings/notifications?tab=${next}`,
    );
  };

  const [smsForms, setSmsForms] = useState({
    sparrow: smsDraft(platformState.platforms.sparrow),
    twilio: smsDraft(platformState.platforms.twilio),
  });
  const [emailForm, setEmailForm] = useState(() => emailDraft(platformState.platforms.email));
  const [platformBusy, setPlatformBusy] = useState<string | null>(null);
  const [otpConfirmTarget, setOtpConfirmTarget] = useState<"sms" | "sparrow" | "twilio" | null>(null);

  function editSms(key: "sparrow" | "twilio", fields: Partial<SmsDraft>) {
    setSmsForms((current) => ({ ...current, [key]: { ...current[key], ...fields } }));
  }

  function editEmail(fields: Partial<typeof emailForm>) {
    setEmailForm((current) => ({ ...current, ...fields }));
  }

  async function savePlatform(key: "sms" | "in_app" | "sparrow" | "twilio" | "email", body: Record<string, unknown>) {
    setPlatformBusy(key);
    const result = await updateNotificationPlatformAction(key, body);
    setPlatformBusy(null);
    if (!result.success || !result.data) {
      toast.error(result.message);
      return;
    }

    setPlatformState(result.data);
    if (key === "sparrow" || key === "twilio") {
      editSms(key, { ...smsDraft(result.data.platforms[key]), recipient: smsForms[key].recipient, message: smsForms[key].message });
    }
    if (key === "email") {
      editEmail({ ...emailDraft(result.data.platforms.email), recipient: emailForm.recipient });
    }
    toast.success(result.message);
  }

  async function saveRegistrationSms(enabled: boolean) {
    setPlatformBusy("registration_sms");
    try {
      const formData = new FormData();
      formData.set("farmer_require_mobile_verification__present", "1");
      formData.set("farmer_require_mobile_verification", enabled ? "1" : "0");
      const result = await updateSystemSettingsAction(null, formData);
      if (!result.success || !result.data) {
        toast.error(result.errors?.farmer_require_mobile_verification?.[0] ?? result.message);
        return;
      }

      const required = result.data.settings.farmer_require_mobile_verification;
      setPlatformState((current) => ({
        ...current,
        otp_safety: { ...current.otp_safety, mobile_verification_required: required },
      }));
      toast.success(result.message);
    } catch {
      toast.error(isNe ? "दर्ताको SMS सेटिङ सुरक्षित गर्न सकिएन।" : "Could not save registration SMS settings.");
    } finally {
      setPlatformBusy(null);
    }
  }

  async function saveSms(key: "sms" | "sparrow" | "twilio", confirmed = false) {
    const channel = key === "sms";
    const enabled = channel ? false : smsForms[key].enabled;

    if (!enabled && !confirmed && (channel ? platformState.sms_enabled : platformState.platforms[key].enabled)) {
      setOtpConfirmTarget(key);
      return;
    }
    setOtpConfirmTarget(null);

    if (channel) {
      await savePlatform("sms", { enabled, confirm_otp_impact: confirmed });
      return;
    }

    const draft = smsForms[key];
    const credentials = key === "sparrow"
      ? { token: draft.token.trim() || null }
      : { account_sid: draft.accountSid.trim() || null, auth_token: draft.token.trim() || null };

    await savePlatform(key, {
      enabled,
      confirm_otp_impact: confirmed,
      sender_id: draft.sender.trim() || null,
      cost_per_sms: draft.cost.trim() ? Number(draft.cost) : null,
      credentials,
      clear_credentials: draft.clear,
      ...(key === "twilio" ? { messaging_service_sid: draft.messagingService.trim() || null } : {}),
    });
  }

  async function saveEmail() {
    await savePlatform("email", {
      enabled: emailForm.enabled,
      ...(emailForm.mailer ? { mailer: emailForm.mailer, provider_enabled: emailForm.providerEnabled } : {}),
      from_address: emailForm.fromAddress.trim() || null,
      from_name: emailForm.fromName.trim() || null,
      ...(emailForm.mailer === "smtp" ? {
        host: emailForm.host.trim() || null,
        port: emailForm.port ? Number(emailForm.port) : null,
        scheme: emailForm.scheme,
        username: emailForm.username.trim() || null,
        password: emailForm.password || null,
        clear_credentials: emailForm.clear,
      } : {}),
    });
  }

  async function handleTestPlatform(key: "in_app" | "sparrow" | "twilio" | "email") {
    setPlatformBusy(`test:${key}`);
    const body = key === "in_app" ? {} : key === "email"
      ? { email: emailForm.recipient.trim() }
      : { mobile: smsForms[key].recipient.trim(), message: smsForms[key].message.trim() || null };
    const result = await testNotificationPlatformAction(key, body);
    setPlatformBusy(null);

    if (result.success) {
      if (result.data?.platform) {
        setPlatformState(result.data.platform);
      }
      toast.success(result.message);
      return;
    }

    setPlatformState((current) => ({
      ...current,
      platforms: {
        ...current.platforms,
        [key]: { ...current.platforms[key], last_test_status: "failed", last_tested_at: null, last_test_message: result.message },
      },
    }));
    toast.error(result.message);
  }

  const emailChanged = settingsChanged(emailForm, emailDraft(platformState.platforms.email));

  // --- Tab 2: Centralized Templates State ---
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState("");
  const [templateChannelFilter, setTemplateChannelFilter] = useState("");
  const [templateModal, setTemplateModal] = useState<TemplateFormDraft | null>(null);
  const [templatePreviewLang, setTemplatePreviewLang] = useState<"ne" | "en">("ne");
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [testingTemplate, setTestingTemplate] = useState<NotificationTemplateRow | null>(
    null,
  );
  const [testChannel, setTestChannel] = useState<"in_app" | "sms" | "email">("in_app");
  const [testLang, setTestLang] = useState<"ne" | "en">("ne");
  const [testTarget, setTestTarget] = useState("");
  const [sendingTemplateTest, setSendingTemplateTest] = useState(false);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (templateCategoryFilter && tpl.category !== templateCategoryFilter) {
        return false;
      }
      if (
        templateChannelFilter &&
        !(tpl.channels ?? ["in_app", "sms", "email"]).includes(
          templateChannelFilter as "in_app" | "sms" | "email",
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.code.toLowerCase().includes(q) ||
        tpl.body_ne.toLowerCase().includes(q) ||
        (tpl.body_en ?? "").toLowerCase().includes(q)
      );
    });
  }, [templates, templateSearch, templateCategoryFilter, templateChannelFilter]);

  function openNewTemplateModal() {
    setTemplateModal({
      id: null,
      code: "",
      name: "",
      category: "broadcast",
      channels: ["in_app", "sms", "email"],
      title_ne: "",
      title_en: "",
      body_ne: "",
      body_en: "",
      email_subject_ne: "",
      email_subject_en: "",
      email_body_ne: "",
      email_body_en: "",
      variablesText: "farmer_name, company_name",
      description: "",
      is_active: true,
      is_system: false,
    });
  }

  function openEditTemplateModal(tpl: NotificationTemplateRow) {
    setTemplateModal({
      id: tpl.id,
      code: tpl.code,
      name: tpl.name,
      category: tpl.category || "broadcast",
      channels:
        tpl.channels && tpl.channels.length > 0
          ? [...tpl.channels]
          : ["in_app", "sms", "email"],
      title_ne: tpl.title_ne ?? "",
      title_en: tpl.title_en ?? "",
      body_ne: tpl.body_ne ?? "",
      body_en: tpl.body_en ?? "",
      email_subject_ne: tpl.email_subject_ne ?? "",
      email_subject_en: tpl.email_subject_en ?? "",
      email_body_ne: tpl.email_body_ne ?? "",
      email_body_en: tpl.email_body_en ?? "",
      variablesText: (tpl.variables ?? []).join(", "),
      description: tpl.description ?? "",
      is_active: tpl.is_active,
      is_system: tpl.is_system,
    });
  }

  async function handleSaveTemplate() {
    if (!templateModal) return;
    setSavingTemplate(true);
    const variables = templateModal.variablesText
      .split(/[\s,]+/)
      .map((v) => v.trim().replace(/^[{}]+|[{}]+$/g, ""))
      .filter(Boolean);

    const res = await saveNotificationTemplateAction(
      {
        ...(templateModal.id === null ? { code: templateModal.code.trim() } : {}),
        name: templateModal.name.trim(),
        category: templateModal.category,
        channels: templateModal.channels,
        title_ne: templateModal.title_ne.trim() || null,
        title_en: templateModal.title_en.trim() || null,
        body_ne: templateModal.body_ne.trim(),
        body_en: templateModal.body_en.trim() || null,
        email_subject_ne: templateModal.email_subject_ne.trim() || null,
        email_subject_en: templateModal.email_subject_en.trim() || null,
        email_body_ne: templateModal.email_body_ne.trim() || null,
        email_body_en: templateModal.email_body_en.trim() || null,
        variables,
        description: templateModal.description.trim() || null,
        is_active: templateModal.is_active,
      },
      templateModal.id,
    );
    setSavingTemplate(false);

    if (res.success && res.data) {
      const saved = res.data;
      setTemplates((prev) =>
        templateModal.id === null
          ? [saved, ...prev]
          : prev.map((item) => (item.id === saved.id ? saved : item)),
      );
      setTemplateModal(null);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  async function handleSendTemplateTest() {
    if (!testingTemplate) return;
    setSendingTemplateTest(true);
    const res = await testNotificationTemplateAction(testingTemplate.id, {
      channel: testChannel,
      language: testLang,
      ...(testChannel === "sms" && testTarget.trim()
        ? { mobile: testTarget.trim() }
        : {}),
      ...(testChannel === "email" && testTarget.trim()
        ? { email: testTarget.trim() }
        : {}),
    });
    setSendingTemplateTest(false);

    if (res.success) {
      toast.success(res.message);
      setTestingTemplate(null);
    } else {
      toast.error(res.message);
    }
  }

  // --- Tab 3: Automation Rules State ---
  const [ruleBusyKey, setRuleBusyKey] = useState<string | null>(null);
  const [previewRule, setPreviewRule] = useState<AdminNotificationRule | null>(null);
  const [editingRule, setEditingRule] = useState<AdminNotificationRule | null>(null);
  const [ruleTemplateDraft, setRuleTemplateDraft] =
    useState<AdminNotificationTemplates | null>(null);
  const [activeRuleField, setActiveRuleField] = useState<
    | "in_app.title_ne"
    | "in_app.title_en"
    | "in_app.body_ne"
    | "in_app.body_en"
    | "email.subject_ne"
    | "email.subject_en"
    | "email.body_ne"
    | "email.body_en"
    | "sms.body_ne"
    | "sms.body_en"
  >("in_app.body_ne");
  const [savingRuleTemplates, setSavingRuleTemplates] = useState(false);

  function insertRulePlaceholder(ph: string) {
    const token = `{{${ph}}}`;
    setRuleTemplateDraft((prev) => {
      if (!prev) return prev;
      const append = (val: string) =>
        val.endsWith(" ") || val.length === 0 ? `${val}${token}` : `${val} ${token}`;
      const [section, field] = activeRuleField.split(".") as [
        keyof AdminNotificationTemplates,
        string,
      ];
      if (section === "in_app") {
        const key = field as keyof AdminNotificationTemplates["in_app"];
        return { ...prev, in_app: { ...prev.in_app, [key]: append(prev.in_app[key] ?? "") } };
      }
      if (section === "email") {
        const key = field as keyof AdminNotificationTemplates["email"];
        return { ...prev, email: { ...prev.email, [key]: append(prev.email[key] ?? "") } };
      }
      const key = field as keyof AdminNotificationTemplates["sms"];
      return { ...prev, sms: { ...prev.sms, [key]: append(prev.sms[key] ?? "") } };
    });
  }

  function replaceRuleInGroups(updated: AdminNotificationRule) {
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        rules: g.rules.map((r) => (r.key === updated.key ? updated : r)),
      })),
    );
  }

  async function handleToggleRuleEnabled(rule: AdminNotificationRule) {
    const nextEnabled = !(rule.enabled ?? true);
    setRuleBusyKey(`${rule.key}:enabled`);
    const res = await updateNotificationRuleAction(rule.key, {
      enabled: nextEnabled,
    });
    setRuleBusyKey(null);

    if (res.success && res.data) {
      replaceRuleInGroups(res.data);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  async function handleToggleRuleChannel(
    rule: AdminNotificationRule,
    channel: keyof AdminNotificationChannels,
  ) {
    setRuleBusyKey(`${rule.key}:${channel}`);
    const res = await updateNotificationRuleAction(rule.key, {
      channels: { ...rule.channels, [channel]: !rule.channels[channel] },
    });
    setRuleBusyKey(null);

    if (res.success && res.data) {
      replaceRuleInGroups(res.data);
    } else {
      toast.error(res.message);
    }
  }

  async function handleSaveRuleTemplates() {
    if (!editingRule || !ruleTemplateDraft) return;
    setSavingRuleTemplates(true);
    const res = await updateNotificationRuleAction(editingRule.key, {
      templates: ruleTemplateDraft,
    });
    setSavingRuleTemplates(false);

    if (res.success && res.data) {
      replaceRuleInGroups(res.data);
      setEditingRule(null);
      setRuleTemplateDraft(null);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  // --- Tab 4: Centralized Schedules State ---
  const [scheduleModal, setScheduleModal] = useState<ScheduleFormDraft | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleBusyId, setScheduleBusyId] = useState<number | null>(null);
  const [reportsPending, startReportsTransition] = useTransition();

  function openEditSchedule(row: NotificationScheduleRow) {
    setScheduleModal({
      id: row.id,
      code: row.code,
      name: row.name,
      target_type: row.target_type,
      automation_event: row.automation_event ?? "farm_report_15_day",
      schedule_type: row.schedule_type,
      run_at: row.run_at ? row.run_at.slice(0, 16) : "",
      time_of_day: row.time_of_day ?? "07:00",
      recurrence_type: row.recurrence_type ?? "daily",
      interval_days: row.interval_days !== null ? String(row.interval_days) : "1",
      reminder_offset_days:
        row.reminder_offset_days !== null ? String(row.reminder_offset_days) : "",
      timezone: row.timezone || "Asia/Kathmandu",
      is_active: row.is_active,
    });
  }

  function openNewSchedule() {
    setScheduleModal({
      id: null,
      code: "",
      name: "",
      target_type: "automation",
      automation_event: "vaccination_reminder",
      schedule_type: "recurring",
      run_at: "",
      time_of_day: "08:00",
      recurrence_type: "daily",
      interval_days: "1",
      reminder_offset_days: "3",
      timezone: "Asia/Kathmandu",
      is_active: true,
    });
  }

  async function handleSaveSchedule() {
    if (!scheduleModal) return;
    setSavingSchedule(true);
    const res = await saveNotificationScheduleAction(
      {
        ...(scheduleModal.id === null
          ? {
              code: scheduleModal.code.trim(),
              target_type: scheduleModal.target_type,
              automation_event: scheduleModal.automation_event,
            }
          : {}),
        name: scheduleModal.name.trim(),
        schedule_type: scheduleModal.schedule_type,
        run_at:
          scheduleModal.schedule_type === "one_time" && scheduleModal.run_at
            ? scheduleModal.run_at
            : null,
        time_of_day:
          scheduleModal.schedule_type === "recurring"
            ? scheduleModal.time_of_day
            : null,
        recurrence_type:
          scheduleModal.schedule_type === "recurring"
            ? scheduleModal.recurrence_type
            : null,
        interval_days:
          scheduleModal.schedule_type === "recurring" && scheduleModal.interval_days
            ? Number(scheduleModal.interval_days)
            : null,
        reminder_offset_days:
          scheduleModal.reminder_offset_days.trim() !== ""
            ? Number(scheduleModal.reminder_offset_days)
            : null,
        timezone: scheduleModal.timezone,
        is_active: scheduleModal.is_active,
      },
      scheduleModal.id,
    );
    setSavingSchedule(false);

    if (res.success && res.data) {
      const saved = res.data;
      setSchedules((prev) =>
        scheduleModal.id === null
          ? [...prev, saved]
          : prev.map((s) => (s.id === saved.id ? saved : s)),
      );
      setScheduleModal(null);
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  async function handleToggleScheduleActive(row: NotificationScheduleRow) {
    setScheduleBusyId(row.id);
    const res = await saveNotificationScheduleAction(
      { is_active: !row.is_active },
      row.id,
    );
    setScheduleBusyId(null);

    if (res.success && res.data) {
      const saved = res.data;
      setSchedules((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  async function handleRunScheduleNow(row: NotificationScheduleRow) {
    setScheduleBusyId(row.id);
    const res = await runNotificationScheduleNowAction(row.id);
    setScheduleBusyId(null);

    if (res.success && res.data) {
      const saved = res.data;
      setSchedules((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  function handleGenerate15DayReports() {
    startReportsTransition(async () => {
      const res = await generateFarmSmsReportsAction();
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  function handleRetry15DayReport(reportId: number) {
    startReportsTransition(async () => {
      const res = await retryFarmSmsReportAction(reportId);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "सेटिङहरू" : "Settings"}
        title={isNe ? "सूचना सेटिङ (Notification Settings)" : "Notification Settings"}
        description={
          isNe
            ? "इन-एप, नेपालको Sparrow SMS, भारतको Twilio SMS, इमेल, द्विभाषिक टेम्प्लेट, स्वचालन र तालिका एकै ठाउँबाट व्यवस्थापन गर्नुहोस्।"
            : "Centralized configuration for communication platforms, bilingual templates, event automations, and recurring delivery schedules."
        }
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={platformState.enabled_channels.in_app ? "brand" : "neutral"}>
              In-App {platformState.enabled_channels.in_app ? "Ready" : "Unavailable"}
            </Badge>
            <Badge tone={platformState.enabled_channels.sms ? "brand" : "neutral"}>
              SMS {platformState.enabled_channels.sms ? "Ready" : "Unavailable"}
            </Badge>
            <Badge tone={platformState.enabled_channels.email ? "brand" : "neutral"}>
              Email {platformState.enabled_channels.email ? "Ready" : "Unavailable"}
            </Badge>
          </div>
        }
      />

      <TabStrip
        ariaLabel={isNe ? "सूचना सेटिङ ट्याबहरू" : "Notification Settings Tabs"}
        value={tab}
        onChange={selectTab}
        items={[
          {
            id: "platforms",
            label: isNe ? "प्लेटफर्म कन्फिगरेसन" : "Platform Configuration",
            icon: <Settings2 className="size-4" aria-hidden="true" />,
          },
          {
            id: "templates",
            label: isNe ? "टेम्प्लेटहरू" : "Templates",
            icon: <Sparkles className="size-4" aria-hidden="true" />,
          },
          {
            id: "automation",
            label: isNe ? "स्वचालन (Automation)" : "Automation",
            icon: <Bell className="size-4" aria-hidden="true" />,
          },
          {
            id: "schedule",
            label: isNe ? "तालिका (Schedule)" : "Schedule",
            icon: <CalendarClock className="size-4" aria-hidden="true" />,
          },
        ]}
      />

      {/* ==================== TAB 1: PLATFORM CONFIGURATION ==================== */}
      {tab === "platforms" && (
        <div className="space-y-4">
          {platformState.otp_safety.mobile_verification_required && (
            <Alert tone="warning" title={isNe ? "मोबाइल OTP आवश्यक छ" : "Mobile OTP is required"}>
              {isNe
                ? "किसान दर्ताका लागि मोबाइल प्रमाणीकरण आवश्यक छ। SMS च्यानल बन्द गर्न पहिले दर्ताको SMS प्रमाणीकरण बन्द गर्नुहोस्।"
                : "Turn off registration SMS verification before disabling the SMS channel."}
            </Alert>
          )}

          <Card className="flex flex-wrap items-center justify-between gap-4 border border-line p-4">
            <div>
              <h2 className="text-sm font-bold text-ink">{isNe ? "SMS च्यानल" : "SMS channel"}</h2>
              <p className="mt-1 text-sm text-muted">
                {isNe ? "नेपाल (+977) → Sparrow · भारत (+91) → Twilio" : "Nepal (+977) → Sparrow · India (+91) → Twilio"}
              </p>
            </div>
            <PlatformToggle
              checked={platformState.sms_enabled}
              disabled={platformBusy !== null}
              label={isNe ? "SMS सक्षम गर्नुहोस्" : "Enable SMS channel"}
              onChange={(enabled) => void (enabled ? savePlatform("sms", { enabled }) : saveSms("sms"))}
            />
          </Card>

          <Card className="flex flex-wrap items-center justify-between gap-4 border border-line p-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-ink">
                {isNe ? "किसान दर्ताको SMS प्रमाणीकरण" : "Farmer registration SMS verification"}
              </h2>
              <p className="text-sm text-muted">
                {isNe
                  ? "यो बन्द हुँदा अधिकृत कर्मचारीले खाता स्वीकृत गर्नुअघि मोबाइल नम्बर पुष्टि गर्छन्।"
                  : "When off, an authorized reviewer must confirm the farmer’s mobile number before approving the account."}
              </p>
              {!canManageRegistration ? (
                <p className="text-xs text-muted">{isNe ? "यसलाई परिवर्तन गर्न प्रणाली सेटिङको अनुमति चाहिन्छ।" : "Changing this requires System Settings access."}</p>
              ) : !platformState.enabled_channels.sms && !platformState.otp_safety.mobile_verification_required ? (
                <p className="text-xs text-muted">{isNe ? "पहिले SMS च्यानल र एउटा प्रदायक कन्फिगर गर्नुहोस्।" : "Enable the SMS channel and configure a provider first."}</p>
              ) : null}
            </div>
            <PlatformToggle
              checked={platformState.otp_safety.mobile_verification_required}
              disabled={platformBusy !== null || !canManageRegistration ||
                (!platformState.otp_safety.mobile_verification_required && !platformState.enabled_channels.sms)}
              label={isNe ? "किसान दर्ताका लागि SMS कोड आवश्यक गर्नुहोस्" : "Require an SMS code for registration"}
              onChange={(enabled) => void saveRegistrationSms(enabled)}
            />
          </Card>

          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Card className="space-y-4 border border-line p-5">
              <PlatformHeading icon={Bell} title={isNe ? "इन-एप सूचनाहरू" : "In-App Notifications"} configured />
              <PlatformToggle
                label={isNe ? "इन-एप च्यानल सक्षम गर्नुहोस्" : "Enable In-App channel"}
                checked={platformState.platforms.in_app.enabled}
                disabled={platformBusy !== null}
                onChange={(enabled) => void savePlatform("in_app", { enabled })}
              />
              <p className="text-sm text-muted">{isNe ? "परीक्षण सूचना तपाईंको आफ्नै इनबक्समा आउँछ।" : "The test appears in your own notification inbox."}</p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={platformBusy === "test:in_app"}
                disabled={!platformState.platforms.in_app.enabled || platformBusy !== null}
                onClick={() => void handleTestPlatform("in_app")}
              >
                {isNe ? "इन-एप परीक्षण" : "Test In-App Notification"}
              </Button>
              <PlatformResult config={platformState.platforms.in_app} locale={locale} logHref="/admin/notifications/in-app-logs" />
            </Card>

            <Card className="space-y-4 border border-line p-5">
              <PlatformHeading icon={Mail} title={isNe ? "इमेल" : "Email"} configured={platformState.platforms.email.configured} />
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                <PlatformToggle checked={emailForm.enabled} label={isNe ? "इमेल च्यानल सक्षम गर्नुहोस्" : "Enable Email channel"} onChange={(enabled) => editEmail({ enabled })} />
                {emailForm.mailer && (
                  <PlatformToggle
                    checked={emailForm.providerEnabled}
                    label={isNe ? "चयनित प्रदायक सक्षम गर्नुहोस्" : "Enable selected email provider"}
                    onChange={(providerEnabled) => editEmail({ providerEnabled })}
                  />
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label={isNe ? "इमेल प्रदायक" : "Email provider"} htmlFor="platform-mailer" className="sm:col-span-2">
                  <Select id="platform-mailer" value={emailForm.mailer} onChange={(e) => editEmail({
                    mailer: e.target.value,
                    providerEnabled: platformState.platforms.email.providers[e.target.value] ?? true,
                  })}>
                    <option value="">{isNe ? "प्रदायक चयन गर्नुहोस्" : "Select a provider"}</option>
                    {emailForm.mailer && !platformState.platforms.email.available_mailers.includes(emailForm.mailer) && (
                      <option value={emailForm.mailer} disabled>{mailerNames[emailForm.mailer]} (unavailable)</option>
                    )}
                    {platformState.platforms.email.available_mailers.map((mailer) => (
                      <option key={mailer} value={mailer}>{mailerNames[mailer]}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label={isNe ? "पठाउने इमेल" : "From address"} htmlFor="email-from-address">
                  <Input id="email-from-address" type="email" value={emailForm.fromAddress} onChange={(e) => editEmail({ fromAddress: e.target.value })} />
                </FormField>
                <FormField label={isNe ? "पठाउने नाम" : "From name"} htmlFor="email-from-name">
                  <Input id="email-from-name" value={emailForm.fromName} onChange={(e) => editEmail({ fromName: e.target.value })} />
                </FormField>
                {emailForm.mailer === "smtp" && (
                  <>
                    <FormField label="SMTP host" htmlFor="smtp-host">
                      <Input id="smtp-host" value={emailForm.host} onChange={(e) => editEmail({ host: e.target.value })} />
                    </FormField>
                    <FormField label="SMTP port" htmlFor="smtp-port">
                      <Input id="smtp-port" type="number" min={1} max={65535} value={emailForm.port} onChange={(e) => editEmail({ port: e.target.value })} />
                    </FormField>
                    <FormField label={isNe ? "इन्क्रिप्सन" : "Encryption"} htmlFor="smtp-tls" className="sm:col-span-2">
                      <Select id="smtp-tls" value={emailForm.scheme} onChange={(e) => editEmail({ scheme: e.target.value })}>
                        <option value="tls">Require STARTTLS</option>
                        <option value="smtps">Implicit TLS</option>
                        <option value="smtp">SMTP relay (no authentication)</option>
                      </Select>
                    </FormField>
                    <FormField label="SMTP username" htmlFor="smtp-username">
                      <Input id="smtp-username" autoComplete="off" disabled={emailForm.clear}
                        placeholder={platformState.platforms.email.has_username ? "Saved" : ""}
                        value={emailForm.username} onChange={(e) => editEmail({ username: e.target.value })} />
                    </FormField>
                    <FormField label="SMTP password" htmlFor="smtp-password">
                      <Input id="smtp-password" type="password" autoComplete="new-password" disabled={emailForm.clear}
                        placeholder={platformState.platforms.email.has_password ? "Saved" : ""}
                        value={emailForm.password} onChange={(e) => editEmail({ password: e.target.value })} />
                    </FormField>
                    <PlatformToggle checked={emailForm.clear} label={isNe ? "SMTP प्रमाणहरू हटाउनुहोस्" : "Clear SMTP credentials on save"} onChange={(clear) => editEmail({ clear })} />
                  </>
                )}
              </div>
              <Button type="button" size="sm" loading={platformBusy === "email"} disabled={platformBusy !== null} onClick={() => void saveEmail()}>
                {isNe ? "इमेल सेटिङ सुरक्षित गर्नुहोस्" : "Save Email Settings"}
              </Button>
              <PlatformResult config={platformState.platforms.email} locale={locale} logHref="/admin/notifications/email-logs" />
              {emailChanged && <p className="text-xs text-muted">{isNe ? "परीक्षण गर्न पहिले सेटिङ सुरक्षित गर्नुहोस्।" : "Save changes before testing."}</p>}
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <FormField label={isNe ? "परीक्षण इमेल ठेगाना" : "Authorized test email"} htmlFor="platform-test-email" className="min-w-0 flex-1">
                  <Input id="platform-test-email" type="email" value={emailForm.recipient} onChange={(e) => editEmail({ recipient: e.target.value })} />
                </FormField>
                <Button type="button" size="sm" variant="secondary" loading={platformBusy === "test:email"}
                  disabled={platformBusy !== null || !emailForm.recipient.trim() || !platformState.enabled_channels.email
                    || emailChanged}
                  onClick={() => void handleTestPlatform("email")}>
                  {isNe ? "इमेल परीक्षण" : "Test Email"}
                </Button>
              </div>
            </Card>

            {(["sparrow", "twilio"] as const).map((key) => {
              const config = platformState.platforms[key];
              const draft = smsForms[key];
              const isTwilio = key === "twilio";
              const changed = settingsChanged(draft, smsDraft(config));
              return (
                <Card key={key} className="space-y-4 border border-line p-5">
                  <PlatformHeading icon={MessageSquare} title={isTwilio ? "Twilio · India (+91)" : "Sparrow SMS · Nepal (+977)"} configured={config.configured} />
                  <PlatformToggle checked={draft.enabled} label={isNe ? "प्रदायक सक्षम गर्नुहोस्" : "Enable provider"} onChange={(enabled) => editSms(key, { enabled })} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label={isTwilio ? "From number or Sender ID" : "Sender ID"} htmlFor={key + "-sender"}>
                      <Input id={key + "-sender"} value={draft.sender} onChange={(e) => editSms(key, { sender: e.target.value })} />
                    </FormField>
                    <FormField label={isTwilio ? "Estimated cost per segment (INR)" : "Estimated cost per segment (NPR)"} htmlFor={key + "-cost"}>
                      <Input id={key + "-cost"} type="number" min={0} step="0.0001" value={draft.cost} onChange={(e) => editSms(key, { cost: e.target.value })} />
                    </FormField>
                    {isTwilio && (
                      <>
                        <FormField label="Messaging Service SID" htmlFor="twilio-messaging-service" hint="Optional. Takes precedence over From.">
                          <Input id="twilio-messaging-service" value={draft.messagingService} onChange={(e) => editSms(key, { messagingService: e.target.value })} />
                        </FormField>
                        <FormField label="Account SID" htmlFor="twilio-account">
                          <Input id="twilio-account" type="password" autoComplete="off" disabled={draft.clear}
                            placeholder={config.credential_fields?.has_account_sid ? "Saved" : ""}
                            value={draft.accountSid} onChange={(e) => editSms(key, { accountSid: e.target.value })} />
                        </FormField>
                      </>
                    )}
                    <FormField label={isTwilio ? "Auth Token" : "API token"} htmlFor={key + "-token"}>
                      <Input id={key + "-token"} type="password" autoComplete="new-password" disabled={draft.clear}
                        placeholder={(isTwilio ? config.credential_fields?.has_auth_token : config.credential_fields?.has_token) ? "Saved" : ""}
                        value={draft.token} onChange={(e) => editSms(key, { token: e.target.value })} />
                    </FormField>
                    <PlatformToggle checked={draft.clear} label={isNe ? "SMS प्रमाणहरू हटाउनुहोस्" : "Clear SMS credentials on save"} onChange={(clear) => editSms(key, { clear })} />
                  </div>
                  <Button type="button" size="sm" loading={platformBusy === key} disabled={platformBusy !== null} onClick={() => void saveSms(key)}>
                    {isNe ? "SMS सेटिङ सुरक्षित गर्नुहोस्" : "Save SMS Settings"}
                  </Button>
                  <PlatformResult config={config} locale={locale} logHref="/admin/notifications/sms-logs" />
                  {changed && <p className="text-xs text-muted">{isNe ? "परीक्षण गर्न पहिले सेटिङ सुरक्षित गर्नुहोस्।" : "Save changes before testing."}</p>}
                  <div className="grid gap-2 border-t border-line pt-3 sm:grid-cols-2">
                    <FormField label={isNe ? "परीक्षण मोबाइल" : "Authorized test mobile"} htmlFor={key + "-test-mobile"}>
                      <Input id={key + "-test-mobile"} type="tel" placeholder={isTwilio ? "+91" : "+977"}
                        value={draft.recipient} onChange={(e) => editSms(key, { recipient: e.target.value })} />
                    </FormField>
                    {isTwilio && (
                      <FormField label={isNe ? "परीक्षण सन्देश (वैकल्पिक)" : "Test message (optional)"} htmlFor="twilio-test-text"
                        hint="Use approved template text for an India domestic sender.">
                        <Input id="twilio-test-text" maxLength={500} value={draft.message} onChange={(e) => editSms(key, { message: e.target.value })} />
                      </FormField>
                    )}
                    <Button type="button" size="sm" variant="secondary" className="justify-self-start sm:col-span-2" loading={platformBusy === `test:${key}`}
                      disabled={platformBusy !== null || !config.enabled || !config.configured || !platformState.sms_enabled
                        || !draft.recipient.trim() || changed}
                      onClick={() => void handleTestPlatform(key)}>
                      {isNe ? "SMS परीक्षण" : "Test SMS"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "templates" && (
        <div className="space-y-4">
          <Card className="border border-line bg-surface p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-end gap-2.5">
                <FormField
                  label={isNe ? "टेम्प्लेट खोज्नुहोस्" : "Search Templates"}
                  htmlFor="tpl-search"
                  className="min-w-[220px] flex-1"
                >
                  <Input
                    id="tpl-search"
                    placeholder={
                      isNe
                        ? "नाम, कुञ्जी (code) वा सन्देश..."
                        : "Search by name, template key, or body..."
                    }
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                  />
                </FormField>

                <FormField
                  label={isNe ? "श्रेणी" : "Category"}
                  htmlFor="tpl-category-filter"
                >
                  <Select
                    id="tpl-category-filter"
                    value={templateCategoryFilter}
                    onChange={(e) => setTemplateCategoryFilter(e.target.value)}
                  >
                    <option value="">{isNe ? "सबै श्रेणी" : "All categories"}</option>
                    {TEMPLATE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {isNe ? cat.labelNe : cat.labelEn}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "च्यानल" : "Channel"}
                  htmlFor="tpl-channel-filter"
                >
                  <Select
                    id="tpl-channel-filter"
                    value={templateChannelFilter}
                    onChange={(e) => setTemplateChannelFilter(e.target.value)}
                  >
                    <option value="">{isNe ? "सबै च्यानल" : "All channels"}</option>
                    <option value="in_app">In-App</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                  </Select>
                </FormField>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={openNewTemplateModal}
                className="bg-brand-700 text-white hover:bg-brand-800"
              >
                <Plus className="mr-1.5 size-4" aria-hidden="true" />
                {isNe ? "नयाँ टेम्प्लेट" : "New Template"}
              </Button>
            </div>
          </Card>

          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            {filteredTemplates.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  compact
                  title={
                    isNe
                      ? "कुनै सूचना टेम्प्लेट भेटिएन।"
                      : "No notification templates match these filters."
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                      <th className="px-4 py-3">{isNe ? "टेम्प्लेट र कुञ्जी" : "Template & Key"}</th>
                      <th className="px-4 py-3">{isNe ? "श्रेणी" : "Category"}</th>
                      <th className="px-4 py-3">{isNe ? "च्यानलहरू" : "Channels"}</th>
                      <th className="px-4 py-3">{isNe ? "सन्देश नमूना (NE / EN)" : "Content Preview"}</th>
                      <th className="px-4 py-3">{isNe ? "स्थिति" : "Status"}</th>
                      <th className="px-4 py-3 text-right">{isNe ? "कार्य" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredTemplates.map((tpl) => (
                      <tr key={tpl.id} className="align-top hover:bg-canvas/40">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink">{tpl.name}</div>
                          <code className="mt-0.5 inline-block rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                            {tpl.code}
                          </code>
                          {tpl.variables && tpl.variables.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {tpl.variables.slice(0, 5).map((v) => (
                                <span
                                  key={v}
                                  className="rounded border border-brand-200 bg-brand-50/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-800"
                                >
                                  {`{{${v}}}`}
                                </span>
                              ))}
                              {tpl.variables.length > 5 && (
                                <span className="text-[10px] text-muted">
                                  +{tpl.variables.length - 5}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="neutral">{tpl.category}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(tpl.channels ?? ["in_app", "sms", "email"]).map((ch) => (
                              <Badge key={ch} tone="info">
                                {ch === "in_app" ? "In-App" : ch.toUpperCase()}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="max-w-md px-4 py-3 text-xs text-muted">
                          <p className="line-clamp-2 text-ink">{tpl.body_ne}</p>
                          {tpl.body_en && (
                            <p className="mt-0.5 line-clamp-1 text-muted">{tpl.body_en}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={tpl.is_active ? "success" : "warning"}>
                            {tpl.is_active
                              ? isNe
                                ? "सक्रिय"
                                : "Active"
                              : isNe
                                ? "निष्क्रिय"
                                : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setTestingTemplate(tpl);
                                setTestChannel(
                                  (tpl.channels?.[0] as "in_app" | "sms" | "email") ??
                                    "in_app",
                                );
                                setTestTarget("");
                              }}
                            >
                              <Eye className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "परीक्षण" : "Preview / Test"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => openEditTemplateModal(tpl)}
                            >
                              <Pencil className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "सम्पादन" : "Edit"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==================== TAB 3: AUTOMATION ==================== */}
      {tab === "automation" && (
        <div className="space-y-4">
          {groups.map((group) => (
            <Card
              key={group.key}
              padded={false}
              className="overflow-hidden border border-line bg-surface"
            >
              <div className="flex flex-col gap-1 border-b border-line bg-canvas/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div>
                  <h2 className="text-sm font-bold text-ink">{group.name}</h2>
                  {group.description && (
                    <p className="mt-0.5 text-xs text-muted">{group.description}</p>
                  )}
                </div>
                <p className="text-xs text-muted">
                  {isNe
                    ? "घटना ट्रिगर र च्यानलहरू सक्रिय वा बन्द गर्नुहोस्"
                    : "Enable triggers and toggle one or multiple channels per event"}
                </p>
              </div>

              <div className="divide-y divide-line">
                {group.rules.map((rule) => {
                  const isRuleEnabled = rule.enabled ?? true;
                  const linkedSchedule = rule.schedule_code
                    ? schedules.find((s) => s.code === rule.schedule_code)
                    : null;

                  return (
                    <div
                      key={rule.key}
                      className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0 max-w-2xl space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-ink">{rule.name}</h3>
                          <span className="inline-flex items-center rounded-md bg-canvas px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                            TO: {rule.recipient}
                          </span>
                          {rule.trigger_event && (
                            <code className="rounded border border-line bg-canvas/70 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                              {rule.trigger_event}
                            </code>
                          )}
                          {!isRuleEnabled && (
                            <Badge tone="warning">
                              {isNe ? "बन्द गरिएको" : "Disabled"}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-muted">
                          {rule.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted">
                          {rule.template_key && (
                            <span>
                              Template:{" "}
                              <code className="font-mono font-semibold text-ink">
                                {rule.template_key}
                              </code>
                            </span>
                          )}
                          {linkedSchedule && (
                            <button
                              type="button"
                              onClick={() => selectTab("schedule")}
                              className="inline-flex items-center gap-1 rounded border border-brand-200 bg-brand-50 px-2 py-0.5 font-semibold text-brand-800 hover:bg-brand-100"
                            >
                              <CalendarClock className="size-3" aria-hidden="true" />
                              {linkedSchedule.recurrence_type === "every_15_days"
                                ? "Every 15 days"
                                : "Daily"}{" "}
                              @ {linkedSchedule.time_of_day ?? "07:00"} (
                              {linkedSchedule.timezone})
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                        <label className="mr-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-canvas/60 px-2.5 py-2 text-xs font-semibold text-ink">
                          <input
                            type="checkbox"
                            checked={isRuleEnabled}
                            disabled={ruleBusyKey !== null}
                            onChange={() => void handleToggleRuleEnabled(rule)}
                            className="size-3.5 rounded border-line accent-brand-700"
                          />
                          {isRuleEnabled
                            ? isNe
                              ? "सक्रिय"
                              : "Enabled"
                            : isNe
                              ? "बन्द"
                              : "Off"}
                        </label>

                        {CHANNEL_PILLS.map(({ key, labelEn, labelNe, Icon }) => {
                          const active = rule.channels[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              disabled={!isRuleEnabled || ruleBusyKey !== null}
                              onClick={() => void handleToggleRuleChannel(rule, key)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                active
                                  ? "border-brand-700 bg-brand-50 text-brand-800"
                                  : "border-line bg-surface text-muted hover:bg-canvas hover:text-ink"
                              }`}
                            >
                              <Icon aria-hidden="true" className="size-3.5" />
                              {isNe ? labelNe : labelEn}
                              <span
                                aria-hidden="true"
                                className={`size-1.5 rounded-full ${
                                  active ? "bg-brand-700" : "bg-line-strong"
                                }`}
                              />
                            </button>
                          );
                        })}

                        <Button type="button" size="sm" variant="secondary" onClick={() => setPreviewRule(rule)}>
                          <Eye aria-hidden="true" className="mr-1.5 size-3.5" />
                          {isNe ? "सन्देश पूर्वावलोकन" : "Preview message"}
                        </Button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRule(rule);
                            setRuleTemplateDraft(copyTemplates(rule.templates));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          {isNe ? "टेम्प्लेट" : "Templates"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ==================== TAB 4: SCHEDULE ==================== */}
      {tab === "schedule" && (
        <div className="space-y-5">
          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  {isNe
                    ? "स्वचालित र निर्धारित सूचना तालिकाहरू"
                    : "Scheduled & Recurring Notification Jobs"}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {isNe
                    ? "१५-दिने फार्म रिपोर्ट, खोप/प्रजनन/भेटघाट रिमाइन्डर र निर्धारित प्रसारणहरू Laravel Scheduler मार्फत सुरक्षित रूपमा चल्छन्।"
                    : "Executed by Laravel Scheduler and queued background jobs with distributed lock protection against duplicate runs."}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={openNewSchedule}
                className="bg-brand-700 text-white hover:bg-brand-800"
              >
                <Plus className="mr-1.5 size-4" aria-hidden="true" />
                {isNe ? "नयाँ तालिका" : "New Schedule"}
              </Button>
            </div>

            {schedules.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  compact
                  title={isNe ? "कुनै तालिका छैन।" : "No notification schedules configured."}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                      <th className="px-4 py-3">{isNe ? "तालिकाको नाम" : "Schedule"}</th>
                      <th className="px-4 py-3">{isNe ? "सम्बन्धित कार्य" : "Target"}</th>
                      <th className="px-4 py-3">{isNe ? "समय र आवृत्ति" : "Recurrence & Offset"}</th>
                      <th className="px-4 py-3">{isNe ? "समय क्षेत्र" : "Timezone"}</th>
                      <th className="px-4 py-3">{isNe ? "अर्को / पछिल्लो रन" : "Next / Last Run"}</th>
                      <th className="px-4 py-3">{isNe ? "स्थिति" : "Status"}</th>
                      <th className="px-4 py-3 text-right">{isNe ? "कार्य" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {schedules.map((sch) => (
                      <tr key={sch.id} className="align-top hover:bg-canvas/40">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink">{sch.name}</div>
                          <code className="font-mono text-[11px] text-muted">
                            {sch.code}
                          </code>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <Badge
                            tone={sch.target_type === "broadcast" ? "info" : "brand"}
                          >
                            {sch.target_type === "broadcast"
                              ? "Scheduled Broadcast"
                              : `Automation: ${sch.automation_event ?? "custom"}`}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink">
                          <div className="font-medium">
                            {sch.schedule_type === "one_time"
                              ? `One-time: ${
                                  sch.run_at ? formatDateTime(sch.run_at, locale) : "—"
                                }`
                              : `${
                                  sch.recurrence_type === "every_15_days"
                                    ? "Every 15 days"
                                    : sch.recurrence_type === "weekly"
                                      ? "Weekly"
                                      : sch.recurrence_type === "monthly"
                                        ? "Monthly"
                                        : "Daily"
                                } at ${sch.time_of_day ?? "07:00"}`}
                          </div>
                          {sch.reminder_offset_days !== null && (
                            <div className="text-muted">
                              Offset: {sch.reminder_offset_days} day(s) before due date
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted">
                          {sch.timezone}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="text-ink">
                            Next:{" "}
                            <span className="font-medium">
                              {sch.next_run_at
                                ? formatDateTime(sch.next_run_at, locale)
                                : "—"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-muted">
                            Last:{" "}
                            {sch.last_run_at
                              ? formatDateTime(sch.last_run_at, locale)
                              : isNe
                                ? "अहिलेसम्म चलेको छैन"
                                : "Never"}
                            {sch.last_run_status && (
                              <span
                                className={`ml-1.5 font-semibold ${
                                  sch.last_run_status === "succeeded"
                                    ? "text-brand-700"
                                    : "text-danger-600"
                                }`}
                              >
                                ({sch.last_run_status})
                              </span>
                            )}
                          </div>
                          {sch.last_run_summary && (
                            <div className="mt-0.5 max-w-xs truncate text-[11px] text-muted">
                              {sch.last_run_summary}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={scheduleBusyId === sch.id}
                            onClick={() => void handleToggleScheduleActive(sch)}
                            className="cursor-pointer"
                          >
                            <Badge tone={sch.is_active ? "success" : "neutral"}>
                              {sch.is_active
                                ? isNe
                                  ? "सक्रिय"
                                  : "Enabled"
                                : isNe
                                  ? "बन्द"
                                  : "Disabled"}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              loading={scheduleBusyId === sch.id}
                              onClick={() => void handleRunScheduleNow(sch)}
                            >
                              <Play className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "अहिले चलाउनुहोस्" : "Run Now"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => openEditSchedule(sch)}
                            >
                              <Pencil className="mr-1 size-3.5" aria-hidden="true" />
                              {isNe ? "सम्पादन" : "Edit"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Integrated 15-Day Automated Farm Activity Reports ledger */}
          <Card padded={false} className="overflow-hidden border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  {isNe
                    ? "१५-दिने स्वचालित फार्म गतिविधि रिपोर्ट इतिहास"
                    : "Automated 15-Day Farm Activity Report Runs"}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {isNe
                    ? "प्रति किसान र १५-दिने अवधि दोहोरिन नदिई पठाइएका फार्म सारांश रिपोर्टहरू।"
                    : "Per-farmer 15-day milk, sales, feed, supplement, vaccination, and vet summary dispatches with duplicate-period protection."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {farmReportSummary && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <Badge tone="neutral">Total: {farmReportSummary.total}</Badge>
                    <Badge tone="success">Sent: {farmReportSummary.sent}</Badge>
                    {farmReportSummary.failed > 0 && (
                      <Badge tone="danger">Failed: {farmReportSummary.failed}</Badge>
                    )}
                  </div>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={reportsPending}
                  onClick={handleGenerate15DayReports}
                >
                  {isNe ? "बाँकी १५-दिने रिपोर्ट बनाउनुहोस्" : "Generate Due 15-Day Reports"}
                </Button>
              </div>
            </div>

            {farmReports.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  compact
                  title={
                    isNe
                      ? "अहिलेसम्म कुनै १५-दिने रिपोर्ट पठाइएको छैन।"
                      : "No 15-day farm activity reports generated yet."
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                      <th className="px-4 py-2.5">{isNe ? "किसान" : "Farmer"}</th>
                      <th className="px-4 py-2.5">{isNe ? "१५-दिने अवधि" : "15-Day Period"}</th>
                      <th className="px-4 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                      <th className="px-4 py-2.5">{isNe ? "सारांश सन्देश" : "Summary Message"}</th>
                      <th className="px-4 py-2.5 text-right">{isNe ? "कार्य" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {farmReports.slice(0, 15).map((report) => (
                      <tr key={report.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-ink">
                            {report.farmer?.full_name ?? "—"}
                          </div>
                          <div className="font-mono text-xs text-muted">
                            {report.farmer?.farmer_code ?? ""} ·{" "}
                            {report.farmer?.mobile ?? ""}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-muted">
                          {report.period_start?.slice(0, 10)} →{" "}
                          {report.period_end?.slice(0, 10)}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            tone={
                              report.status === "sent"
                                ? "success"
                                : report.status === "failed"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {report.status}
                          </Badge>
                        </td>
                        <td
                          className="max-w-md truncate px-4 py-2.5 text-xs text-muted"
                          title={report.message_body ?? ""}
                        >
                          {report.message_body ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {report.status === "failed" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              loading={reportsPending}
                              onClick={() => handleRetry15DayReport(report.id)}
                            >
                              {isNe ? "पुनः प्रयास" : "Retry"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==================== OTP SAFETY CONFIRMATION DIALOG ==================== */}
      <ConfirmDialog
        open={otpConfirmTarget !== null}
        title={
          isNe
            ? "SMS प्रमाणीकरण (OTP) चेतावनी"
            : "Confirm Disabling SMS"
        }
        description={
          isNe
            ? "यो SMS प्रदायक बन्द गर्दा सम्बन्धित देशका प्रयोगकर्ताहरूका लागि SMS OTP लगइन र पासवर्ड रिसेट कोडहरू रोकिनेछन्। प्रयोगकर्ताहरूले पासवर्डमार्फत लगइन गर्न सक्ने पुष्टि गर्नुहुन्छ? पुराना SMS लगहरू सुरक्षित रहनेछन्।"
            : "Disabling SMS stops login and password-reset codes for affected users. Confirm they have another way to sign in."
        }
        confirmLabel={isNe ? "पुष्टि गरी बन्द गर्नुहोस्" : "Confirm & Disable"}
        cancelLabel={isNe ? "रद्द गर्नुहोस्" : "Cancel"}
        loading={platformBusy === otpConfirmTarget}
        onCancel={() => setOtpConfirmTarget(null)}
        onConfirm={() => {
          if (otpConfirmTarget) {
            void saveSms(otpConfirmTarget, true);
          }
        }}
      />

      {/* ==================== CREATE / EDIT TEMPLATE DIALOG ==================== */}
      <Dialog
        open={templateModal !== null}
        onClose={() => !savingTemplate && setTemplateModal(null)}
        title={
          templateModal?.id
            ? `${isNe ? "टेम्प्लेट सम्पादन" : "Edit Template"}: ${templateModal.name}`
            : isNe
              ? "नयाँ सूचना टेम्प्लेट"
              : "Create Notification Template"
        }
        description={
          isNe
            ? "डायनामिक भेरिएबलहरू (जस्तै {{farmer_name}}) स्वचालित रूपमा जाँच गरिन्छन्। OTP टेम्प्लेटमा {{code}} अनिवार्य छ।"
            : "Dynamic placeholders are validated before saving. Required OTP placeholders like {{code}} are protected."
        }
        size="lg"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={savingTemplate}
              onClick={() => setTemplateModal(null)}
            >
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button
              type="button"
              loading={savingTemplate}
              onClick={() => void handleSaveTemplate()}
              className="bg-brand-700 text-white hover:bg-brand-800"
            >
              <Save className="mr-1.5 size-4" aria-hidden="true" />
              {isNe ? "टेम्प्लेट सुरक्षित गर्नुहोस्" : "Save Template"}
            </Button>
          </>
        }
      >
        {templateModal && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField
                label={isNe ? "टेम्प्लेट नाम" : "Template Name"}
                htmlFor="modal-tpl-name"
                required
              >
                <Input
                  id="modal-tpl-name"
                  value={templateModal.name}
                  onChange={(e) =>
                    setTemplateModal((p) => (p ? { ...p, name: e.target.value } : p))
                  }
                />
              </FormField>

              <FormField
                label={isNe ? "युनिक कुञ्जी (Key)" : "Unique Template Key"}
                htmlFor="modal-tpl-code"
                required
              >
                <Input
                  id="modal-tpl-code"
                  disabled={templateModal.id !== null}
                  placeholder="e.g. seasonal_advisory"
                  value={templateModal.code}
                  onChange={(e) =>
                    setTemplateModal((p) => (p ? { ...p, code: e.target.value } : p))
                  }
                />
              </FormField>

              <FormField
                label={isNe ? "श्रेणी" : "Category"}
                htmlFor="modal-tpl-cat"
                required
              >
                <Select
                  id="modal-tpl-cat"
                  value={templateModal.category}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, category: e.target.value } : p,
                    )
                  }
                >
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {isNe ? cat.labelNe : cat.labelEn}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line bg-canvas/50 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-ink">
                  {isNe ? "समर्थित च्यानलहरू:" : "Supported Channels:"}
                </span>
                {(["in_app", "sms", "email"] as const).map((ch) => (
                  <label key={ch} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={templateModal.channels.includes(ch)}
                      onChange={(e) =>
                        setTemplateModal((p) => {
                          if (!p) return p;
                          const next = e.target.checked
                            ? Array.from(new Set([...p.channels, ch]))
                            : p.channels.filter((item) => item !== ch);
                          return { ...p, channels: next.length > 0 ? next : [ch] };
                        })
                      }
                      className="size-3.5 rounded border-line accent-brand-700"
                    />
                    <span className="font-medium uppercase">{ch.replace("_", "-")}</span>
                  </label>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={templateModal.is_active}
                  disabled={templateModal.code === "otp"}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, is_active: e.target.checked } : p,
                    )
                  }
                  className="size-3.5 rounded border-line accent-brand-700"
                />
                {isNe ? "सक्रिय (Active)" : "Active"}
              </label>
            </div>

            <FormField
              label={
                isNe
                  ? "समर्थित डायनामिक भेरिएबलहरू (कमाद्वारा छुट्याउनुहोस्)"
                  : "Supported Dynamic Variables (comma separated)"
              }
              htmlFor="modal-tpl-vars"
            >
              <Input
                id="modal-tpl-vars"
                placeholder="farmer_name, date, company_name"
                value={templateModal.variablesText}
                onChange={(e) =>
                  setTemplateModal((p) =>
                    p ? { ...p, variablesText: e.target.value } : p,
                  )
                }
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label="In-App Title (Nepali)"
                htmlFor="modal-tpl-title-ne"
              >
                <Input
                  id="modal-tpl-title-ne"
                  value={templateModal.title_ne}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, title_ne: e.target.value } : p,
                    )
                  }
                />
              </FormField>
              <FormField
                label="In-App Title (English)"
                htmlFor="modal-tpl-title-en"
              >
                <Input
                  id="modal-tpl-title-en"
                  value={templateModal.title_en}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, title_en: e.target.value } : p,
                    )
                  }
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label="SMS / Message Body (Nepali)"
                htmlFor="modal-tpl-body-ne"
                required
              >
                <Textarea
                  id="modal-tpl-body-ne"
                  rows={3}
                  value={templateModal.body_ne}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, body_ne: e.target.value } : p,
                    )
                  }
                />
              </FormField>
              <FormField
                label="SMS / Message Body (English)"
                htmlFor="modal-tpl-body-en"
              >
                <Textarea
                  id="modal-tpl-body-en"
                  rows={3}
                  value={templateModal.body_en}
                  onChange={(e) =>
                    setTemplateModal((p) =>
                      p ? { ...p, body_en: e.target.value } : p,
                    )
                  }
                />
              </FormField>
            </div>

            {templateModal.channels.includes("email") && (
              <div className="space-y-3 border-t border-line pt-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    label="Email Subject (Nepali)"
                    htmlFor="modal-tpl-esub-ne"
                  >
                    <Input
                      id="modal-tpl-esub-ne"
                      value={templateModal.email_subject_ne}
                      onChange={(e) =>
                        setTemplateModal((p) =>
                          p ? { ...p, email_subject_ne: e.target.value } : p,
                        )
                      }
                    />
                  </FormField>
                  <FormField
                    label="Email Subject (English)"
                    htmlFor="modal-tpl-esub-en"
                  >
                    <Input
                      id="modal-tpl-esub-en"
                      value={templateModal.email_subject_en}
                      onChange={(e) =>
                        setTemplateModal((p) =>
                          p ? { ...p, email_subject_en: e.target.value } : p,
                        )
                      }
                    />
                  </FormField>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Email Body (Nepali)" htmlFor="modal-tpl-ebody-ne">
                    <Textarea
                      id="modal-tpl-ebody-ne"
                      rows={3}
                      value={templateModal.email_body_ne}
                      onChange={(e) =>
                        setTemplateModal((p) =>
                          p ? { ...p, email_body_ne: e.target.value } : p,
                        )
                      }
                    />
                  </FormField>
                  <FormField label="Email Body (English)" htmlFor="modal-tpl-ebody-en">
                    <Textarea
                      id="modal-tpl-ebody-en"
                      rows={3}
                      value={templateModal.email_body_en}
                      onChange={(e) =>
                        setTemplateModal((p) =>
                          p ? { ...p, email_body_en: e.target.value } : p,
                        )
                      }
                    />
                  </FormField>
                </div>
              </div>
            )}

            {/* Live Rendered Preview */}
            <div className="rounded-control border border-brand-200 bg-brand-50/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-brand-900">
                  {isNe ? "प्रत्यक्ष नमूना (Live Preview)" : "Live Template Preview"}
                </span>
                <div className="inline-flex rounded border border-brand-700 overflow-hidden text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setTemplatePreviewLang("ne")}
                    className={`px-2.5 py-0.5 ${
                      templatePreviewLang === "ne"
                        ? "bg-brand-800 text-white"
                        : "bg-surface text-brand-800"
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplatePreviewLang("en")}
                    className={`px-2.5 py-0.5 ${
                      templatePreviewLang === "en"
                        ? "bg-brand-800 text-white"
                        : "bg-surface text-brand-800"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
              <p className="text-xs font-bold text-ink">
                {renderPreviewText(
                  templatePreviewLang === "en"
                    ? templateModal.title_en || templateModal.title_ne || templateModal.name
                    : templateModal.title_ne || templateModal.name,
                  templatePreviewLang,
                )}
              </p>
              <p className="whitespace-pre-line text-xs text-ink/90">
                {renderPreviewText(
                  templatePreviewLang === "en"
                    ? templateModal.body_en || templateModal.body_ne
                    : templateModal.body_ne,
                  templatePreviewLang,
                )}
              </p>
            </div>
          </div>
        )}
      </Dialog>

      {/* ==================== PREVIEW & TEST TEMPLATE DIALOG ==================== */}
      <Dialog
        open={testingTemplate !== null}
        onClose={() => !sendingTemplateTest && setTestingTemplate(null)}
        title={
          testingTemplate
            ? `${isNe ? "टेम्प्लेट परीक्षण" : "Preview & Test Template"}: ${testingTemplate.name}`
            : "Test Template"
        }
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={sendingTemplateTest}
              onClick={() => setTestingTemplate(null)}
            >
              {isNe ? "बन्द गर्नुहोस्" : "Close"}
            </Button>
            <Button
              type="button"
              loading={sendingTemplateTest}
              onClick={() => void handleSendTemplateTest()}
              className="bg-brand-700 text-white hover:bg-brand-800"
            >
              <Send className="mr-1.5 size-3.5" aria-hidden="true" />
              {isNe ? "परीक्षण पठाउनुहोस्" : "Send Test"}
            </Button>
          </>
        }
      >
        {testingTemplate && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={isNe ? "च्यानल" : "Channel"} htmlFor="test-tpl-ch">
                <Select
                  id="test-tpl-ch"
                  value={testChannel}
                  onChange={(e) =>
                    setTestChannel(e.target.value as "in_app" | "sms" | "email")
                  }
                >
                  <option value="in_app">In-App Notification</option>
                  <option value="sms">SMS</option>
                  <option value="email">Email</option>
                </Select>
              </FormField>

              <FormField label={isNe ? "भाषा" : "Language"} htmlFor="test-tpl-lang">
                <Select
                  id="test-tpl-lang"
                  value={testLang}
                  onChange={(e) => setTestLang(e.target.value as "ne" | "en")}
                >
                  <option value="ne">नेपाली (Nepali)</option>
                  <option value="en">English</option>
                </Select>
              </FormField>
            </div>

            {testChannel === "sms" && (
              <FormField
                label={isNe ? "मोबाइल नम्बर" : "Recipient Mobile Number"}
                htmlFor="test-tpl-mobile"
              >
                <Input
                  id="test-tpl-mobile"
                  placeholder="+9779800000001"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                />
              </FormField>
            )}

            {testChannel === "email" && (
              <FormField
                label={isNe ? "इमेल ठेगाना" : "Recipient Email Address"}
                htmlFor="test-tpl-email"
              >
                <Input
                  id="test-tpl-email"
                  type="email"
                  placeholder="admin@feedax.com.np"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                />
              </FormField>
            )}

            <div className="rounded-control border border-line bg-canvas/60 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-ink">
                {renderPreviewText(
                  testLang === "en"
                    ? testingTemplate.title_en ||
                        testingTemplate.title_ne ||
                        testingTemplate.name
                    : testingTemplate.title_ne || testingTemplate.name,
                  testLang,
                )}
              </p>
              <p className="whitespace-pre-line text-muted">
                {renderPreviewText(
                  testLang === "en"
                    ? testingTemplate.body_en || testingTemplate.body_ne
                    : testingTemplate.body_ne,
                  testLang,
                )}
              </p>
            </div>
          </div>
        )}
      </Dialog>

      {/* ==================== AUTOMATION RULE PREVIEW & TEMPLATES DIALOGS ==================== */}
      <Dialog
        open={previewRule !== null}
        onClose={() => setPreviewRule(null)}
        title={previewRule?.name ?? (isNe ? "सन्देश पूर्वावलोकन" : "Message preview")}
        description={previewRule?.description}
        size="lg"
        footer={
          previewRule ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPreviewRule(null)}
              >
                {isNe ? "बन्द गर्नुहोस्" : "Close"}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const target = previewRule;
                  setPreviewRule(null);
                  setEditingRule(target);
                  setRuleTemplateDraft(copyTemplates(target.templates));
                }}
                className="bg-brand-700 text-white hover:bg-brand-800"
              >
                <Pencil className="mr-1.5 size-3.5" aria-hidden="true" />
                {isNe ? "टेम्प्लेट सम्पादन गर्नुहोस्" : "Edit Templates"}
              </Button>
            </>
          ) : undefined
        }
      >
        {previewRule && (
          <AutomationMessagePreview
            key={previewRule.key}
            templates={previewRule.templates}
            channels={previewRule.channels}
            locale={locale}
            defaultMode="all"
          />
        )}
      </Dialog>

      <Dialog
        open={editingRule !== null && ruleTemplateDraft !== null}
        onClose={() => {
          if (!savingRuleTemplates) {
            setEditingRule(null);
            setRuleTemplateDraft(null);
          }
        }}
        title={
          editingRule
            ? `Edit Templates: ${editingRule.name}`
            : "Edit Automation Templates"
        }
        description={editingRule?.description}
        size="lg"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={savingRuleTemplates}
              onClick={() => {
                setEditingRule(null);
                setRuleTemplateDraft(null);
              }}
            >
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button
              type="button"
              loading={savingRuleTemplates}
              onClick={() => void handleSaveRuleTemplates()}
              className="bg-brand-700 text-white hover:bg-brand-800"
            >
              <Save className="mr-1.5 size-4" aria-hidden="true" />
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Templates"}
            </Button>
          </>
        }
      >
        {editingRule && ruleTemplateDraft && (
          <div className="space-y-5">
            <AutomationMessagePreview
              templates={ruleTemplateDraft}
              channels={editingRule.channels}
              locale={locale}
              live
            />

            <div className="rounded-control border border-line bg-canvas/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {isNe ? "उपलब्ध प्लेसहोल्डरहरू" : "Available Placeholders"}
                </p>
                <span className="text-[11px] text-muted">
                  {isNe
                    ? "फिल्डमा थप्न प्लेसहोल्डरमा क्लिक गर्नुहोस्"
                    : "Click a placeholder chip to insert into the focused field"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {editingRule.placeholders.map((ph) => (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => insertRulePlaceholder(ph)}
                    className="cursor-pointer rounded-md border border-brand-200 bg-brand-50 px-2 py-1 font-mono text-[11px] font-semibold text-brand-800 transition-colors hover:border-brand-400 hover:bg-brand-100"
                  >
                    {`+ {{${ph}}}`}
                  </button>
                ))}
              </div>
            </div>

            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <Bell className="size-4" aria-hidden="true" />
                Internal Notification Template
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Title (Nepali)" htmlFor="rule-inapp-tne">
                  <Input
                    id="rule-inapp-tne"
                    value={ruleTemplateDraft.in_app.title_ne}
                    onFocus={() => setActiveRuleField("in_app.title_ne")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              in_app: { ...p.in_app, title_ne: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
                <FormField label="Title (English)" htmlFor="rule-inapp-ten">
                  <Input
                    id="rule-inapp-ten"
                    value={ruleTemplateDraft.in_app.title_en}
                    onFocus={() => setActiveRuleField("in_app.title_en")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              in_app: { ...p.in_app, title_en: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Body (Nepali)" htmlFor="rule-inapp-bne">
                  <Textarea
                    id="rule-inapp-bne"
                    rows={3}
                    value={ruleTemplateDraft.in_app.body_ne}
                    onFocus={() => setActiveRuleField("in_app.body_ne")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              in_app: { ...p.in_app, body_ne: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
                <FormField label="Body (English)" htmlFor="rule-inapp-ben">
                  <Textarea
                    id="rule-inapp-ben"
                    rows={3}
                    value={ruleTemplateDraft.in_app.body_en}
                    onFocus={() => setActiveRuleField("in_app.body_en")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              in_app: { ...p.in_app, body_en: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
              </div>
            </section>

            <section className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <Mail className="size-4" aria-hidden="true" />
                Email Template
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Email Subject (Nepali)" htmlFor="rule-em-sne">
                  <Input
                    id="rule-em-sne"
                    value={ruleTemplateDraft.email.subject_ne}
                    onFocus={() => setActiveRuleField("email.subject_ne")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              email: { ...p.email, subject_ne: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
                <FormField label="Email Subject (English)" htmlFor="rule-em-sen">
                  <Input
                    id="rule-em-sen"
                    value={ruleTemplateDraft.email.subject_en}
                    onFocus={() => setActiveRuleField("email.subject_en")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              email: { ...p.email, subject_en: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Email Body (Nepali)" htmlFor="rule-em-bne">
                  <Textarea
                    id="rule-em-bne"
                    rows={3}
                    value={ruleTemplateDraft.email.body_ne}
                    onFocus={() => setActiveRuleField("email.body_ne")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              email: { ...p.email, body_ne: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
                <FormField label="Email Body (English)" htmlFor="rule-em-ben">
                  <Textarea
                    id="rule-em-ben"
                    rows={3}
                    value={ruleTemplateDraft.email.body_en}
                    onFocus={() => setActiveRuleField("email.body_en")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? {
                              ...p,
                              email: { ...p.email, body_en: e.target.value },
                            }
                          : p,
                      )
                    }
                  />
                </FormField>
              </div>
            </section>

            <section className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <MessageSquare className="size-4" aria-hidden="true" />
                SMS Template
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="SMS Body (Nepali)" htmlFor="rule-sms-ne">
                  <Textarea
                    id="rule-sms-ne"
                    rows={2}
                    value={ruleTemplateDraft.sms.body_ne}
                    onFocus={() => setActiveRuleField("sms.body_ne")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? { ...p, sms: { ...p.sms, body_ne: e.target.value } }
                          : p,
                      )
                    }
                  />
                </FormField>
                <FormField label="SMS Body (English)" htmlFor="rule-sms-en">
                  <Textarea
                    id="rule-sms-en"
                    rows={2}
                    value={ruleTemplateDraft.sms.body_en}
                    onFocus={() => setActiveRuleField("sms.body_en")}
                    onChange={(e) =>
                      setRuleTemplateDraft((p) =>
                        p
                          ? { ...p, sms: { ...p.sms, body_en: e.target.value } }
                          : p,
                      )
                    }
                  />
                </FormField>
              </div>
            </section>
          </div>
        )}
      </Dialog>

      {/* ==================== CREATE / EDIT SCHEDULE DIALOG ==================== */}
      <Dialog
        open={scheduleModal !== null}
        onClose={() => !savingSchedule && setScheduleModal(null)}
        title={
          scheduleModal?.id
            ? `${isNe ? "तालिका सम्पादन" : "Edit Schedule"}: ${scheduleModal.name}`
            : isNe
              ? "नयाँ सूचना तालिका"
              : "Create Notification Schedule"
        }
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={savingSchedule}
              onClick={() => setScheduleModal(null)}
            >
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button
              type="button"
              loading={savingSchedule}
              onClick={() => void handleSaveSchedule()}
              className="bg-brand-700 text-white hover:bg-brand-800"
            >
              <Save className="mr-1.5 size-4" aria-hidden="true" />
              {isNe ? "तालिका सुरक्षित गर्नुहोस्" : "Save Schedule"}
            </Button>
          </>
        }
      >
        {scheduleModal && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={isNe ? "तालिका नाम" : "Schedule Name"}
                htmlFor="sch-name"
                required
              >
                <Input
                  id="sch-name"
                  value={scheduleModal.name}
                  onChange={(e) =>
                    setScheduleModal((p) => (p ? { ...p, name: e.target.value } : p))
                  }
                />
              </FormField>
              <FormField
                label={isNe ? "कोड" : "Unique Schedule Code"}
                htmlFor="sch-code"
                required
              >
                <Input
                  id="sch-code"
                  disabled={scheduleModal.id !== null}
                  placeholder="vaccination_3day_followup"
                  value={scheduleModal.code}
                  onChange={(e) =>
                    setScheduleModal((p) => (p ? { ...p, code: e.target.value } : p))
                  }
                />
              </FormField>
            </div>

            {scheduleModal.id === null && (
              <FormField
                label={isNe ? "सम्बन्धित स्वचालन घटना" : "Associated Automation Event"}
                htmlFor="sch-event"
              >
                <Select
                  id="sch-event"
                  value={scheduleModal.automation_event}
                  onChange={(e) =>
                    setScheduleModal((p) =>
                      p ? { ...p, automation_event: e.target.value } : p,
                    )
                  }
                >
                  <option value="farm_report_15_day">
                    Automated 15-Day Farm Activity Reports
                  </option>
                  <option value="vaccination_reminder">
                    Upcoming Vaccination Reminders
                  </option>
                  <option value="reproductive_reminder">
                    Upcoming Reproductive Reminders
                  </option>
                  <option value="appointment_reminder">
                    Veterinarian Appointment Reminders
                  </option>
                  <option value="subscription_expiry">
                    Subscription Expiry Reminders
                  </option>
                </Select>
              </FormField>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={isNe ? "तालिका प्रकार" : "Schedule Type"}
                htmlFor="sch-type"
              >
                <Select
                  id="sch-type"
                  value={scheduleModal.schedule_type}
                  onChange={(e) =>
                    setScheduleModal((p) =>
                      p
                        ? {
                            ...p,
                            schedule_type: e.target.value as "one_time" | "recurring",
                          }
                        : p,
                    )
                  }
                >
                  <option value="recurring">Recurring</option>
                  <option value="one_time">One-Time</option>
                </Select>
              </FormField>

              <FormField
                label={isNe ? "देश समय क्षेत्र" : "Country Timezone"}
                htmlFor="sch-tz"
              >
                <Select
                  id="sch-tz"
                  value={scheduleModal.timezone}
                  onChange={(e) =>
                    setScheduleModal((p) =>
                      p ? { ...p, timezone: e.target.value } : p,
                    )
                  }
                >
                  <option value="Asia/Kathmandu">Nepal — Asia/Kathmandu (+05:45)</option>
                  <option value="Asia/Kolkata">India — Asia/Kolkata (+05:30)</option>
                </Select>
              </FormField>
            </div>

            {scheduleModal.schedule_type === "recurring" ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <FormField
                  label={isNe ? "आवृत्ति" : "Recurrence Interval"}
                  htmlFor="sch-rec"
                >
                  <Select
                    id="sch-rec"
                    value={scheduleModal.recurrence_type}
                    onChange={(e) => {
                      const val = e.target.value as
                        | "daily"
                        | "every_15_days"
                        | "weekly"
                        | "monthly";
                      setScheduleModal((p) =>
                        p
                          ? {
                              ...p,
                              recurrence_type: val,
                              interval_days:
                                val === "every_15_days"
                                  ? "15"
                                  : val === "weekly"
                                    ? "7"
                                    : val === "monthly"
                                      ? "30"
                                      : "1",
                            }
                          : p,
                      );
                    }}
                  >
                    <option value="daily">Daily</option>
                    <option value="every_15_days">Every 15 Days (Farm Reports)</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </Select>
                </FormField>

                <FormField
                  label={isNe ? "डेलिभरी समय (HH:MM)" : "Delivery Time"}
                  htmlFor="sch-time"
                >
                  <Input
                    id="sch-time"
                    type="time"
                    value={scheduleModal.time_of_day}
                    onChange={(e) =>
                      setScheduleModal((p) =>
                        p ? { ...p, time_of_day: e.target.value } : p,
                      )
                    }
                  />
                </FormField>

                <FormField
                  label={isNe ? "कति दिन अगाडि (Offset)" : "Reminder Offset (Days)"}
                  htmlFor="sch-offset"
                >
                  <Input
                    id="sch-offset"
                    type="number"
                    min="0"
                    max="90"
                    placeholder="e.g. 7"
                    value={scheduleModal.reminder_offset_days}
                    onChange={(e) =>
                      setScheduleModal((p) =>
                        p ? { ...p, reminder_offset_days: e.target.value } : p,
                      )
                    }
                  />
                </FormField>
              </div>
            ) : (
              <FormField
                label={isNe ? "डेलिभरी मिति र समय" : "Delivery Date & Time"}
                htmlFor="sch-runat"
              >
                <Input
                  id="sch-runat"
                  type="datetime-local"
                  value={scheduleModal.run_at}
                  onChange={(e) =>
                    setScheduleModal((p) =>
                      p ? { ...p, run_at: e.target.value } : p,
                    )
                  }
                />
              </FormField>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={scheduleModal.is_active}
                onChange={(e) =>
                  setScheduleModal((p) =>
                    p ? { ...p, is_active: e.target.checked } : p,
                  )
                }
                className="size-4 rounded border-line accent-brand-700"
              />
              {isNe ? "यो तालिका सक्रिय राख्नुहोस्" : "Enable this schedule"}
            </label>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function smsDraft(config: SmsPlatformConfig) {
  return {
    enabled: config.enabled,
    sender: config.sender_id ?? "",
    accountSid: "",
    token: "",
    messagingService: config.messaging_service_sid ?? "",
    cost: config.cost_per_sms != null ? String(config.cost_per_sms) : "",
    clear: false,
    recipient: "",
    message: "",
  };
}

type SmsDraft = ReturnType<typeof smsDraft>;

function emailDraft(config: EmailPlatformConfig) {
  return {
    enabled: config.enabled,
    providerEnabled: config.provider_enabled,
    mailer: Object.hasOwn(mailerNames, config.mailer) ? config.mailer : "",
    fromAddress: config.from_address,
    fromName: config.from_name,
    host: config.host,
    port: String(config.port || ""),
    scheme: config.scheme,
    username: "",
    password: "",
    clear: false,
    recipient: "",
  };
}

function settingsChanged<T extends { recipient: string; message?: string }>(draft: T, saved: T) {
  return Object.keys(saved).some((key) =>
    key !== "recipient" && key !== "message" && draft[key as keyof T] !== saved[key as keyof T],
  );
}

function PlatformToggle({ checked, label, onChange, disabled }: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
      <input type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)} className="size-4 accent-brand-700" />
      {label}
    </label>
  );
}

function PlatformHeading({ icon: Icon, title, configured }: {
  icon: LucideIcon;
  title: string;
  configured: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
      <Icon className="size-5 text-brand-700" aria-hidden="true" />
      <h2 className="text-sm font-bold text-ink">{title}</h2>
      <Badge tone={configured ? "success" : "warning"}>{configured ? "Configured" : "Setup required"}</Badge>
    </div>
  );
}

function PlatformResult({ config, locale, logHref }: {
  config: { configuration_errors: string[]; last_test_status?: string | null; last_tested_at?: string | null; last_test_message?: string | null };
  locale: "ne" | "en";
  logHref: string;
}) {
  return (
    <div className="space-y-2" aria-live="polite">
      {config.configuration_errors.length > 0 && (
        <p className="text-sm text-muted">{config.configuration_errors.join(" ")}</p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <TestResultChip status={config.last_test_status} at={config.last_tested_at} message={config.last_test_message} locale={locale} />
        <Link href={logHref} className="text-xs font-medium text-brand-700 underline underline-offset-2">
          {locale === "ne" ? "डेलिभरी लग" : "Delivery logs"}
        </Link>
      </div>
    </div>
  );
}

function TestResultChip({
  status,
  at,
  message,
  locale,
}: {
  status?: string | null;
  at?: string | null;
  message?: string | null;
  locale: "ne" | "en";
}) {
  if (!status && !at) {
    return (
      <span className="text-[11px] text-muted">
        {locale === "ne" ? "अहिलेसम्म परीक्षण गरिएको छैन" : "Not tested yet"}
      </span>
    );
  }

  const passed = status === "passed";
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      {passed ? (
        <CheckCircle2 className="size-3.5 text-brand-700" aria-hidden="true" />
      ) : (
        <ShieldAlert className="size-3.5 text-danger-600" aria-hidden="true" />
      )}
      <span className={passed ? "font-semibold text-brand-800" : "font-semibold text-danger-600"}>
        {passed ? "Last test passed" : "Last test failed"}
      </span>
      {at && <span className="text-muted">· {formatDateTime(at, locale)}</span>}
      {message && (
        <span className="break-words text-muted">
          ({message})
        </span>
      )}
    </div>
  );
}
