"use client";

import {
  ArrowLeft,
  Bell,
  CheckSquare,
  Eye,
  FileEdit,
  Mail,
  MessageSquare,
  Search,
  Send,
  Square,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";

import { previewBroadcastAction, submitBroadcastAction } from "./actions";
import type {
  BroadcastMetaPayload,
  BroadcastPreviewPayload,
  NotificationBroadcastRow,
} from "./types";

export function BroadcastCreateView({
  meta,
  initialBroadcast = null,
}: {
  meta: BroadcastMetaPayload;
  initialBroadcast?: NotificationBroadcastRow | null;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();
  const router = useRouter();

  const availableChannels = useMemo(() => {
    const list: Array<{
      id: "in_app" | "sms" | "email";
      label: string;
      hint: string;
      Icon: typeof Bell;
    }> = [];
    if (meta.enabled_channels.in_app) {
      list.push({
        id: "in_app",
        label: isNe ? "इन-एप सूचना" : "In-App",
        hint: isNe ? "एप र ड्यासबोर्ड इनबक्स" : "Dashboard & portal inbox",
        Icon: Bell,
      });
    }
    if (meta.enabled_channels.sms) {
      list.push({
        id: "sms",
        label: "SMS",
        hint: isNe ? "मोबाइल सन्देश (Sparrow / Twilio)" : "Mobile text (Sparrow / Twilio)",
        Icon: MessageSquare,
      });
    }
    if (meta.enabled_channels.email) {
      list.push({
        id: "email",
        label: isNe ? "इमेल" : "Email",
        hint: isNe ? "कन्फिगर गरिएको मेल प्रदायक" : "Configured email transport",
        Icon: Mail,
      });
    }
    return list;
  }, [meta.enabled_channels, isNe]);

  const initialFilters = (initialBroadcast?.audience_filters ?? {}) as Record<
    string,
    unknown
  >;

  const [title, setTitle] = useState(initialBroadcast?.title ?? "");
  const [templateKey, setTemplateKey] = useState(
    initialBroadcast?.template_key ?? "",
  );
  const [channels, setChannels] = useState<Array<"in_app" | "sms" | "email">>(
    () => {
      if (initialBroadcast?.channels && initialBroadcast.channels.length > 0) {
        const valid = initialBroadcast.channels.filter(
          (ch): ch is "in_app" | "sms" | "email" =>
            availableChannels.some((a) => a.id === ch),
        );
        if (valid.length > 0) return valid;
      }
      return availableChannels.length > 0 ? [availableChannels[0].id] : [];
    },
  );

  const [audience, setAudience] = useState<
    "all_farmers" | "selected_farmers" | "staff" | "roles"
  >(() => {
    const raw = initialBroadcast?.audience_type;
    if (raw === "farmers" || raw === "selected_farmers") return "selected_farmers";
    if (raw === "staff" || raw === "roles") return raw;
    return "all_farmers";
  });

  // Tick-to-select recipient state (farmers, staff, roles, countries)
  const [selectedFarmerCodes, setSelectedFarmerCodes] = useState<string[]>(() =>
    Array.isArray(initialFilters.farmer_codes)
      ? (initialFilters.farmer_codes as string[])
      : [],
  );
  const [farmerSearch, setFarmerSearch] = useState("");

  const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>(() =>
    Array.isArray(initialFilters.staff_user_ids)
      ? (initialFilters.staff_user_ids as number[])
      : [],
  );
  const [staffSearch, setStaffSearch] = useState("");

  const [selectedRoles, setSelectedRoles] = useState<string[]>(() =>
    Array.isArray(initialFilters.roles)
      ? (initialFilters.roles as string[])
      : [],
  );

  const [countryCodes, setCountryCodes] = useState<string[]>(() =>
    Array.isArray(initialFilters.country_codes)
      ? (initialFilters.country_codes as string[])
      : [],
  );
  const [regionId, setRegionId] = useState(
    initialFilters.region_id ? String(initialFilters.region_id) : "",
  );
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    "any" | "active" | "none"
  >(
    (initialFilters.subscription_status as "any" | "active" | "none") || "any",
  );
  const [subscriptionPlanId, setSubscriptionPlanId] = useState(
    initialFilters.subscription_plan_id
      ? String(initialFilters.subscription_plan_id)
      : "",
  );

  const [titleNe, setTitleNe] = useState(initialBroadcast?.title_ne ?? "");
  const [titleEn, setTitleEn] = useState(initialBroadcast?.title_en ?? "");
  const [emailSubjectNe, setEmailSubjectNe] = useState(
    initialBroadcast?.email_subject_ne ?? "",
  );
  const [emailSubjectEn, setEmailSubjectEn] = useState(
    initialBroadcast?.email_subject_en ?? "",
  );
  const [messageNe, setMessageNe] = useState(initialBroadcast?.message_ne ?? "");
  const [messageEn, setMessageEn] = useState(initialBroadcast?.message_en ?? "");
  const [deliveryMode, setDeliveryMode] = useState<"now" | "schedule" | "draft">(
    initialBroadcast?.status === "scheduled" ? "schedule" : "now",
  );
  const [scheduledAt, setScheduledAt] = useState(
    initialBroadcast?.scheduled_at
      ? initialBroadcast.scheduled_at.slice(0, 16)
      : "",
  );
  const [timezone, setTimezone] = useState(
    initialBroadcast?.timezone || "Asia/Kathmandu",
  );

  const [preview, setPreview] = useState<BroadcastPreviewPayload | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewLang, setPreviewLang] = useState<"ne" | "en">("ne");
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const allFarmers = useMemo(() => meta.farmers ?? [], [meta.farmers]);
  const allStaff = useMemo(() => meta.staff_members ?? [], [meta.staff_members]);

  const filteredFarmers = useMemo(() => {
    const q = farmerSearch.trim().toLowerCase();
    return allFarmers.filter((f) => {
      if (
        countryCodes.length > 0 &&
        f.country_code &&
        !countryCodes.includes(f.country_code)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        f.full_name.toLowerCase().includes(q) ||
        f.farmer_code.toLowerCase().includes(q) ||
        (f.mobile ?? "").toLowerCase().includes(q) ||
        (f.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [allFarmers, farmerSearch, countryCodes]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return allStaff;
    return allStaff.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.employee_code.toLowerCase().includes(q) ||
        (s.designation ?? "").toLowerCase().includes(q) ||
        (s.mobile ?? "").toLowerCase().includes(q),
    );
  }, [allStaff, staffSearch]);

  function toggleFarmerTick(code: string) {
    setSelectedFarmerCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  function tickAllVisibleFarmers() {
    const visibleCodes = filteredFarmers.map((f) => f.farmer_code);
    setSelectedFarmerCodes((prev) =>
      Array.from(new Set([...prev, ...visibleCodes])),
    );
  }

  function toggleStaffTick(userId: number) {
    setSelectedStaffIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  }

  function tickAllVisibleStaff() {
    const visibleIds = filteredStaff.map((s) => s.user_id);
    setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  }

  function buildPayload(modeOverride?: "now" | "schedule" | "draft") {
    const mode = modeOverride ?? deliveryMode;

    return {
      title: title.trim() || undefined,
      template_key: templateKey || undefined,
      notification_type: "announcement",
      channels,
      audience,
      ...(audience === "selected_farmers"
        ? { farmer_codes: selectedFarmerCodes }
        : {}),
      ...(audience === "staff" && selectedStaffIds.length > 0
        ? { staff_user_ids: selectedStaffIds }
        : {}),
      ...(audience === "roles" ? { roles: selectedRoles } : {}),
      ...(countryCodes.length > 0 ? { country_codes: countryCodes } : {}),
      ...(regionId ? { region_id: Number(regionId) } : {}),
      ...(subscriptionStatus !== "any"
        ? { subscription_status: subscriptionStatus }
        : {}),
      ...(subscriptionPlanId
        ? { subscription_plan_id: Number(subscriptionPlanId) }
        : {}),
      title_ne: titleNe.trim(),
      title_en: titleEn.trim() || undefined,
      email_subject_ne: emailSubjectNe.trim() || undefined,
      email_subject_en: emailSubjectEn.trim() || undefined,
      message_ne: messageNe.trim(),
      message_en: messageEn.trim() || undefined,
      delivery_mode: mode,
      ...(mode === "schedule" && scheduledAt
        ? { scheduled_at: scheduledAt }
        : {}),
      timezone,
    };
  }

  useEffect(() => {
    if (channels.length === 0) return;

    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      const res = await previewBroadcastAction(buildPayload());
      setPreviewLoading(false);
      if (res.success && res.data) {
        setPreview(res.data);
      }
    }, 320);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    audience,
    selectedFarmerCodes,
    selectedStaffIds,
    selectedRoles,
    countryCodes,
    regionId,
    subscriptionStatus,
    subscriptionPlanId,
    channels,
    titleNe,
    titleEn,
    emailSubjectNe,
    emailSubjectEn,
    messageNe,
    messageEn,
  ]);

  function handleSelectTemplate(code: string) {
    setTemplateKey(code);
    const tpl = meta.templates.find((t) => t.code === code);
    if (!tpl) return;

    setTitle((prev) => prev || tpl.name);
    if (code === "announcement") {
      const keepContent = (value: string) =>
        /\{\{?\s*(title|message)\s*\}\}?/i.test(value) ? "" : value;
      setTitleNe(keepContent);
      setTitleEn(keepContent);
      setEmailSubjectNe(keepContent);
      setEmailSubjectEn(keepContent);
      setMessageNe(keepContent);
      setMessageEn(keepContent);
    } else {
      setTitleNe(tpl.title_ne ?? tpl.name);
      setTitleEn(tpl.title_en ?? "");
      setEmailSubjectNe(tpl.email_subject_ne ?? tpl.title_ne ?? tpl.name);
      setEmailSubjectEn(tpl.email_subject_en ?? tpl.title_en ?? "");
      setMessageNe(tpl.body_ne ?? "");
      setMessageEn(tpl.body_en ?? "");
    }

    const allowed = (tpl.channels ?? ["in_app", "sms", "email"]).filter((ch) =>
      availableChannels.some((a) => a.id === ch),
    );
    if (allowed.length > 0) {
      setChannels(allowed);
    }
  }

  async function executeSubmit(modeOverride?: "now" | "schedule" | "draft") {
    const mode = modeOverride ?? deliveryMode;
    if (!titleNe.trim() || !messageNe.trim()) {
      toast.error(
        isNe
          ? "नेपाली शीर्षक र सन्देश सामग्री अनिवार्य छ।"
          : "Nepali title and message content are required.",
      );
      return;
    }
    if (channels.length === 0) {
      toast.error(
        isNe
          ? "कम्तीमा एउटा सञ्चार च्यानल टिक (चयन) गर्नुहोस्।"
          : "Tick at least one enabled communication channel.",
      );
      return;
    }
    if (
      mode !== "draft" &&
      audience === "selected_farmers" &&
      selectedFarmerCodes.length === 0
    ) {
      toast.error(
        isNe
          ? "कृपया सूचीबाट कम्तीमा एक जना किसान टिक गर्नुहोस्।"
          : "Please tick at least one farmer from the list.",
      );
      return;
    }
    if (mode !== "draft" && audience === "roles" && selectedRoles.length === 0) {
      toast.error(
        isNe
          ? "कृपया कम्तीमा एउटा भूमिका टिक गर्नुहोस्।"
          : "Please tick at least one user role.",
      );
      return;
    }

    setSubmitting(true);
    const idempotencyKey =
      mode === "draft"
        ? undefined
        : `bc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const res = await submitBroadcastAction(
      {
        ...buildPayload(mode),
        ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
      },
      initialBroadcast?.id ?? null,
    );
    setSubmitting(false);
    setConfirmSendOpen(false);

    if (res.success) {
      const status = res.data?.broadcast.status;
      if (status === "failed" || status === "partially_failed") {
        toast.error(res.message);
      } else {
        toast.success(res.message);
      }
      router.push("/admin/notifications/broadcast");
      router.refresh();
    } else {
      toast.error(res.message);
    }
  }

  return (
    <div className="w-full space-y-5">
      <PageHeader
        eyebrow={isNe ? "सूचनाहरू · प्रसारण" : "Notifications · Broadcast"}
        title={
          initialBroadcast
            ? isNe
              ? `प्रसारण सम्पादन (#${initialBroadcast.id})`
              : `Edit Broadcast (#${initialBroadcast.id})`
            : isNe
              ? "नयाँ प्रसारण पठाउनुहोस् (New Broadcast)"
              : "New Broadcast"
        }
        description={
          isNe
            ? "च्यानल र प्राप्तकर्ताहरूलाई सजिलै टिक (✓) गरेर छान्नुहोस्, सन्देशको प्रत्यक्ष नमूना हेर्नुहोस् र पठाउनुहोस् वा तालिकाबद्ध गर्नुहोस्।"
            : "Tick channels and recipients easily, review live recipient counts and SMS cost estimates, then send immediately, schedule, or save as a draft."
        }
        actions={
          <Link
            href="/admin/notifications/broadcast"
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand-700"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {isNe ? "प्रसारण सूचीमा फर्कनुहोस्" : "Back to Broadcasts"}
          </Link>
        }
      />

      <div className="grid w-full gap-5 xl:grid-cols-12">
        {/* Main Form Area (8 cols on XL) */}
        <Card className="w-full space-y-6 border border-line bg-surface p-5 xl:col-span-8">
          {availableChannels.length === 0 && (
            <Alert
              tone="warning"
              title={
                isNe
                  ? "कुनै सक्रिय सञ्चार च्यानल छैन"
                  : "No Enabled Communication Channels"
              }
            >
              {isNe
                ? "कृपया Settings → Notification Settings मा गएर कम्तीमा एउटा च्यानल सक्रिय गर्नुहोस्।"
                : "Enable at least one platform in Settings → Notification Settings before sending broadcasts."}
            </Alert>
          )}

          {/* 1. Title & Template */}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={isNe ? "प्रसारण शीर्षक" : "Broadcast Title"}
              htmlFor="bc-title"
              required
            >
              <Input
                id="bc-title"
                placeholder={
                  isNe
                    ? "जस्तै: जाडो मौसमको पशु खोप सूचना"
                    : "e.g. Winter FMD Vaccination Advisory"
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormField>

            <FormField
              label={isNe ? "टेम्प्लेट छान्नुहोस् (ऐच्छिक)" : "Notification Template"}
              htmlFor="bc-template"
            >
              <Select
                id="bc-template"
                value={templateKey}
                onChange={(e) => handleSelectTemplate(e.target.value)}
              >
                <option value="">
                  {isNe ? "— आफ्नै सन्देश लेख्नुहोस् —" : "— Write Custom Message —"}
                </option>
                {meta.templates.map((tpl) => (
                  <option key={tpl.code} value={tpl.code}>
                    {tpl.name} ({tpl.code})
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {/* 2. Tick-to-Select Communication Channels */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-ink">
                {isNe
                  ? "१. सञ्चार च्यानल टिक गर्नुहोस् (एक वा बहु-च्यानल)"
                  : "1. Tick Communication Channels (Single or Multiple)"}
              </p>
              <span className="text-[11px] text-muted">
                {channels.length} {isNe ? "छानिएको" : "selected"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {availableChannels.map(({ id, label, hint, Icon }) => {
                const checked = channels.includes(id);
                return (
                  <label
                    key={id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                      checked
                        ? "border-brand-800 bg-brand-50/70"
                        : "border-line bg-canvas/30 hover:border-brand-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setChannels((prev) =>
                          e.target.checked
                            ? [...prev, id]
                            : prev.filter((ch) => ch !== id),
                        )
                      }
                      className="mt-0.5 size-4 shrink-0 rounded border-line accent-brand-800"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                        <Icon className="size-3.5 text-brand-800" aria-hidden="true" />
                        <span>{label}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">{hint}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Tick-to-Select Recipients & Targeting */}
          <div className="space-y-4 rounded-control border border-line bg-canvas/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink">
                <Users className="size-4 text-brand-700" aria-hidden="true" />
                {isNe
                  ? "२. प्राप्तकर्ता छनोट र लक्षित फिल्टर"
                  : "2. Recipient Selection & Targeting"}
              </div>
              <Badge tone="brand">
                {preview
                  ? `${formatNumber(preview.recipient_count, locale)} ${
                      isNe ? "योग्य प्राप्तकर्ता" : "matching recipients"
                    }`
                  : "..."}
              </Badge>
            </div>

            {/* Audience Type Radio/Card Pills */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  {
                    id: "all_farmers",
                    labelEn: "All Eligible Farmers",
                    labelNe: "सबै सक्रिय किसान",
                  },
                  {
                    id: "selected_farmers",
                    labelEn: "Tick Specific Farmers",
                    labelNe: "किसान टिक गरेर छान्नुहोस्",
                  },
                  {
                    id: "staff",
                    labelEn: "Staff Members",
                    labelNe: "स्टाफ सदस्यहरू",
                  },
                  {
                    id: "roles",
                    labelEn: "Tick User Roles",
                    labelNe: "भूमिका टिक गर्नुहोस्",
                  },
                ] as const
              ).map((opt) => {
                const active = audience === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs font-bold transition-colors ${
                      active
                        ? "border-brand-800 bg-brand-800 text-white"
                        : "border-line bg-surface text-ink hover:border-brand-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="bc_audience"
                      value={opt.id}
                      checked={active}
                      onChange={() => setAudience(opt.id)}
                      className="size-3.5 accent-white"
                    />
                    <span>{isNe ? opt.labelNe : opt.labelEn}</span>
                  </label>
                );
              })}
            </div>

            {/* Easy Tick-to-Select Farmers Panel */}
            {audience === "selected_farmers" && (
              <div className="space-y-2.5 rounded-control border border-line bg-surface p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ink">
                      {isNe ? "किसानहरू टिक (✓) गर्नुहोस्" : "Tick Farmers to Receive"}
                    </span>
                    <Badge tone="brand">
                      {selectedFarmerCodes.length}{" "}
                      {isNe ? "टिक गरिएको" : "selected"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={tickAllVisibleFarmers}
                    >
                      <CheckSquare className="mr-1 size-3.5" aria-hidden="true" />
                      {isNe ? "सबै टिक गर्नुहोस्" : "Select All Visible"}
                    </Button>
                    {selectedFarmerCodes.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedFarmerCodes([])}
                      >
                        <Square className="mr-1 size-3.5" aria-hidden="true" />
                        {isNe ? "खाली गर्नुहोस्" : "Clear"}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label={isNe ? "किसान खोज्नुहोस्" : "Search farmers"}
                    placeholder={
                      isNe
                        ? "किसानको नाम, कोड वा मोबाइल नम्बर खोज्नुहोस्..."
                        : "Search farmer by name, code, or mobile number..."
                    }
                    value={farmerSearch}
                    onChange={(e) => setFarmerSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="max-h-64 divide-y divide-line overflow-y-auto rounded-control border border-line">
                  {filteredFarmers.length === 0 ? (
                    <p className="p-4 text-center text-xs text-muted">
                      {isNe ? "कुनै किसान भेटिएन।" : "No matching active farmers found."}
                    </p>
                  ) : (
                    filteredFarmers.map((f) => {
                      const ticked = selectedFarmerCodes.includes(f.farmer_code);
                      return (
                        <label
                          key={f.farmer_code}
                          className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                            ticked ? "bg-brand-50/70" : "hover:bg-canvas/60"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={ticked}
                              onChange={() => toggleFarmerTick(f.farmer_code)}
                              className="size-4 shrink-0 rounded border-line accent-brand-800"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-ink">
                                {f.full_name}
                              </span>
                              <span className="ml-2 font-mono text-[11px] text-muted">
                                {f.farmer_code}
                              </span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-muted">
                            {f.country_code && (
                              <Badge tone="neutral">{f.country_code}</Badge>
                            )}
                            <span>{f.mobile ?? "—"}</span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Easy Tick-to-Select Staff Panel */}
            {audience === "staff" && (
              <div className="space-y-2.5 rounded-control border border-line bg-surface p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ink">
                      {isNe
                        ? "स्टाफ टिक गर्नुहोस् (खाली छोडेमा सबै सक्रिय स्टाफलाई जान्छ)"
                        : "Tick Specific Staff (or leave unticked to send to all active staff)"}
                    </span>
                    <Badge tone="brand">
                      {selectedStaffIds.length === 0
                        ? isNe
                          ? `सबै (${allStaff.length})`
                          : `All (${allStaff.length})`
                        : `${selectedStaffIds.length} selected`}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={tickAllVisibleStaff}
                    >
                      <CheckSquare className="mr-1 size-3.5" aria-hidden="true" />
                      {isNe ? "सबै टिक गर्नुहोस्" : "Select All"}
                    </Button>
                    {selectedStaffIds.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedStaffIds([])}
                      >
                        <Square className="mr-1 size-3.5" aria-hidden="true" />
                        {isNe ? "सबैमा रिसेट" : "Reset to All Staff"}
                      </Button>
                    )}
                  </div>
                </div>

                {allStaff.length > 5 && (
                  <Input
                    aria-label={isNe ? "स्टाफ खोज्नुहोस्" : "Search staff"}
                    placeholder={
                      isNe
                        ? "नाम, कर्मचारी कोड वा पद खोज्नुहोस्..."
                        : "Search staff by name, code, or designation..."
                    }
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                  />
                )}

                <div className="max-h-56 divide-y divide-line overflow-y-auto rounded-control border border-line">
                  {filteredStaff.length === 0 ? (
                    <p className="p-4 text-center text-xs text-muted">
                      {isNe ? "कुनै स्टाफ भेटिएन।" : "No matching staff profiles found."}
                    </p>
                  ) : (
                    filteredStaff.map((s) => {
                      const ticked = selectedStaffIds.includes(s.user_id);
                      return (
                        <label
                          key={s.user_id}
                          className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                            ticked ? "bg-brand-50/70" : "hover:bg-canvas/60"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={ticked}
                              onChange={() => toggleStaffTick(s.user_id)}
                              className="size-4 shrink-0 rounded border-line accent-brand-800"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-ink">
                                {s.name}
                              </span>
                              <span className="ml-2 font-mono text-[11px] text-muted">
                                {s.employee_code}
                              </span>
                              {s.designation && (
                                <span className="ml-2 text-[11px] text-muted">
                                  · {s.designation}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-muted">
                            {s.mobile ?? "—"}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Easy Tick-to-Select User Roles Panel */}
            {audience === "roles" && (
              <div className="space-y-2 rounded-control border border-line bg-surface p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">
                    {isNe
                      ? "प्रयोगकर्ता भूमिकाहरू टिक (✓) गर्नुहोस्:"
                      : "Tick User Roles to Target:"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelectedRoles([...meta.roles])}
                    >
                      {isNe ? "सबै टिक" : "Select All"}
                    </Button>
                    {selectedRoles.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedRoles([])}
                      >
                        {isNe ? "खाली" : "Clear"}
                      </Button>
                    )}
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {meta.roles.map((roleName) => {
                    const ticked = selectedRoles.includes(roleName);
                    return (
                      <label
                        key={roleName}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-control border px-3 py-2 text-xs font-medium transition-colors ${
                          ticked
                            ? "border-brand-800 bg-brand-50 text-brand-900"
                            : "border-line bg-canvas/30 text-ink hover:border-brand-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={ticked}
                          onChange={(e) =>
                            setSelectedRoles((prev) =>
                              e.target.checked
                                ? [...prev, roleName]
                                : prev.filter((r) => r !== roleName),
                            )
                          }
                          className="size-4 rounded border-line accent-brand-800"
                        />
                        <span>{roleName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Country, Region & Subscription Targeting Filters */}
            <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink">
                  {isNe ? "देश टिक गर्नुहोस्:" : "Country Targeting:"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {meta.countries.map((c) => {
                    const checked = countryCodes.includes(c.code);
                    return (
                      <label
                        key={c.code}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-control border px-2.5 py-1.5 text-xs font-medium ${
                          checked
                            ? "border-brand-800 bg-brand-50 text-brand-900"
                            : "border-line bg-surface text-ink"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setCountryCodes((prev) =>
                              e.target.checked
                                ? [...prev, c.code]
                                : prev.filter((item) => item !== c.code),
                            )
                          }
                          className="size-3.5 rounded border-line accent-brand-800"
                        />
                        <span>
                          {isNe ? c.name_ne || c.name_en : c.name_en} (
                          {c.calling_code})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <FormField
                label={isNe ? "क्षेत्र (प्रदेश / जिल्ला)" : "Region Filter"}
                htmlFor="bc-region"
              >
                <Select
                  id="bc-region"
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value)}
                >
                  <option value="">{isNe ? "सबै क्षेत्र" : "All Regions"}</option>
                  {meta.regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      [{r.level}] {isNe ? r.name_ne || r.name_en : r.name_en}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={isNe ? "सदस्यता फिल्टर" : "Subscription Filter"}
                htmlFor="bc-sub-status"
              >
                <Select
                  id="bc-sub-status"
                  value={subscriptionStatus}
                  onChange={(e) => {
                    setSubscriptionStatus(
                      e.target.value as "any" | "active" | "none",
                    );
                    if (e.target.value !== "active") setSubscriptionPlanId("");
                  }}
                >
                  <option value="any">
                    {isNe ? "सबै (फिल्टर बिना)" : "Any Subscription Status"}
                  </option>
                  <option value="active">
                    {isNe ? "सक्रिय सदस्य मात्र" : "Active Subscribers Only"}
                  </option>
                  <option value="none">
                    {isNe ? "सदस्यता नभएका" : "Without Active Subscription"}
                  </option>
                </Select>
              </FormField>
            </div>

            {subscriptionStatus === "active" &&
              meta.subscription_plans.length > 0 && (
                <FormField
                  label={isNe ? "विशिष्ट सदस्यता योजना" : "Subscription Plan"}
                  htmlFor="bc-sub-plan"
                >
                  <Select
                    id="bc-sub-plan"
                    value={subscriptionPlanId}
                    onChange={(e) => setSubscriptionPlanId(e.target.value)}
                  >
                    <option value="">
                      {isNe ? "सबै सक्रिय योजना" : "All Active Plans"}
                    </option>
                    {meta.subscription_plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isNe ? p.name_ne || p.name : p.name} ({p.currency})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}
          </div>

          {/* 4. Bilingual Content */}
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wide text-ink">
              {isNe
                ? "३. सन्देश सामग्री (नेपाली र अंग्रेजी)"
                : "3. Message Content (Nepali & English)"}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={isNe ? "सूचना शीर्षक (नेपाली)" : "Notification Title (Nepali)"}
                htmlFor="bc-tne"
                required
              >
                <Input
                  id="bc-tne"
                  value={titleNe}
                  onChange={(e) => setTitleNe(e.target.value)}
                />
              </FormField>
              <FormField
                label={
                  isNe ? "सूचना शीर्षक (अंग्रेजी)" : "Notification Title (English)"
                }
                htmlFor="bc-ten"
              >
                <Input
                  id="bc-ten"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                />
              </FormField>
            </div>

            {channels.includes("email") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  label={isNe ? "इमेल विषय (नेपाली)" : "Email Subject (Nepali)"}
                  htmlFor="bc-esub-ne"
                >
                  <Input
                    id="bc-esub-ne"
                    placeholder={titleNe || "FEEDAX सूचना"}
                    value={emailSubjectNe}
                    onChange={(e) => setEmailSubjectNe(e.target.value)}
                  />
                </FormField>
                <FormField
                  label={isNe ? "इमेल विषय (अंग्रेजी)" : "Email Subject (English)"}
                  htmlFor="bc-esub-en"
                >
                  <Input
                    id="bc-esub-en"
                    placeholder={titleEn || "FEEDAX Update"}
                    value={emailSubjectEn}
                    onChange={(e) => setEmailSubjectEn(e.target.value)}
                  />
                </FormField>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={isNe ? "सन्देश (नेपाली)" : "Message Body (Nepali)"}
                htmlFor="bc-mne"
                required
              >
                <Textarea
                  id="bc-mne"
                  rows={4}
                  placeholder="नमस्ते {{farmer_name}}, ..."
                  value={messageNe}
                  onChange={(e) => setMessageNe(e.target.value)}
                />
              </FormField>
              <FormField
                label={isNe ? "सन्देश (अंग्रेजी)" : "Message Body (English)"}
                htmlFor="bc-men"
              >
                <Textarea
                  id="bc-men"
                  rows={4}
                  placeholder="Hello {{farmer_name}}, ..."
                  value={messageEn}
                  onChange={(e) => setMessageEn(e.target.value)}
                />
              </FormField>
            </div>
          </div>

          {/* 5. Delivery Mode & Submit */}
          <div className="space-y-3 rounded-control border border-line bg-canvas/40 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField
                label={isNe ? "पठाउने समय" : "Delivery Mode"}
                htmlFor="bc-mode"
              >
                <Select
                  id="bc-mode"
                  value={deliveryMode}
                  onChange={(e) =>
                    setDeliveryMode(
                      e.target.value as "now" | "schedule" | "draft",
                    )
                  }
                >
                  <option value="now">
                    {isNe ? "तुरुन्त पठाउनुहोस्" : "Send Immediately"}
                  </option>
                  <option value="schedule">
                    {isNe ? "पछिका लागि तालिकाबद्ध" : "Schedule for Later"}
                  </option>
                  <option value="draft">
                    {isNe ? "मस्यौदा सुरक्षित (Draft)" : "Save as Draft"}
                  </option>
                </Select>
              </FormField>

              {deliveryMode === "schedule" && (
                <>
                  <FormField
                    label={isNe ? "डेलिभरी मिति र समय" : "Delivery Date & Time"}
                    htmlFor="bc-sched-at"
                    required
                  >
                    <Input
                      id="bc-sched-at"
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                    />
                  </FormField>
                  <FormField
                    label={isNe ? "समय क्षेत्र" : "Timezone"}
                    htmlFor="bc-tz"
                  >
                    <Select
                      id="bc-tz"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                    >
                      <option value="Asia/Kathmandu">
                        Nepal (Asia/Kathmandu)
                      </option>
                      <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
                    </Select>
                  </FormField>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/admin/notifications/broadcast"
                className="text-xs font-semibold text-muted hover:text-ink"
              >
                {isNe ? "रद्द गरी फर्कनुहोस्" : "Cancel"}
              </Link>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  loading={submitting && deliveryMode === "draft"}
                  disabled={submitting}
                  onClick={() => void executeSubmit("draft")}
                >
                  <FileEdit className="mr-1.5 size-4" aria-hidden="true" />
                  {isNe ? "मस्यौदा सुरक्षित" : "Save as Draft"}
                </Button>

                <Button
                  type="button"
                  disabled={
                    submitting ||
                    availableChannels.length === 0 ||
                    channels.length === 0
                  }
                  onClick={() => {
                    if (deliveryMode === "draft") {
                      void executeSubmit("draft");
                    } else {
                      setConfirmSendOpen(true);
                    }
                  }}
                  className="bg-brand-800 text-white hover:bg-brand-900"
                >
                  <Send className="mr-1.5 size-4" aria-hidden="true" />
                  {deliveryMode === "schedule"
                    ? isNe
                      ? "प्रसारण तालिकाबद्ध गर्नुहोस्"
                      : "Schedule Broadcast"
                    : isNe
                      ? "समीक्षा गरी पठाउनुहोस्"
                      : "Review & Send Broadcast"}
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Sticky Live Preview & Cost Estimate Sidebar (4 cols on XL) */}
        <div className="space-y-4 xl:col-span-4">
          <Card className="space-y-4 border border-line bg-surface p-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <Eye className="size-4 text-brand-700" aria-hidden="true" />
                <h2 className="text-sm font-bold text-ink">
                  {isNe
                    ? "प्रत्यक्ष सारांश र लागत अनुमान"
                    : "Live Preview & Cost Estimate"}
                </h2>
              </div>
              {previewLoading && (
                <span className="text-[11px] text-muted">
                  {isNe ? "गणना..." : "Updating..."}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-control border border-line bg-canvas/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted">
                  {isNe ? "प्राप्तकर्ता संख्या" : "Recipient Count"}
                </p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {preview ? formatNumber(preview.recipient_count, locale) : "—"}
                </p>
              </div>

              <div className="rounded-control border border-line bg-canvas/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted">
                  {isNe ? "SMS सेग्मेन्ट" : "Est. SMS Segments"}
                </p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {preview
                    ? formatNumber(preview.estimated_segments, locale)
                    : "0"}
                </p>
              </div>
            </div>

            {preview && (
              <div className="space-y-2 rounded-control border border-line bg-canvas/40 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">In-App Eligible:</span>
                  <span className="font-semibold text-ink">
                    {preview.eligible_by_channel.in_app}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">SMS Eligible:</span>
                  <span className="font-semibold text-ink">
                    {preview.eligible_by_channel.sms}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Email Eligible:</span>
                  <span className="font-semibold text-ink">
                    {preview.eligible_by_channel.email}
                  </span>
                </div>
                <div className="flex justify-between border-t border-line pt-2">
                  <span className="text-muted">
                    {isNe ? "अनुमानित SMS लागत:" : "Estimated SMS Cost:"}
                  </span>
                  <span className="font-bold text-brand-800">
                    {Object.keys(preview.estimated_costs ?? {}).length > 0
                      ? Object.entries(preview.estimated_costs ?? {}).map(([currency, cost]) => `${currency} ${cost.toFixed(2)}`).join(" · ")
                      : isNe
                        ? "दर सेट गरिएको छैन"
                        : "Set rate in Settings"}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-muted">
                  {isNe ? "सन्देश नमूना" : "Rendered Preview"}
                </span>
                <div className="inline-flex overflow-hidden rounded border border-brand-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewLang("ne")}
                    className={`px-2.5 py-0.5 ${
                      previewLang === "ne"
                        ? "bg-brand-800 text-white"
                        : "bg-surface text-brand-800"
                    }`}
                  >
                    नेपाली
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang("en")}
                    className={`px-2.5 py-0.5 ${
                      previewLang === "en"
                        ? "bg-brand-800 text-white"
                        : "bg-surface text-brand-800"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 rounded-control border border-brand-200 bg-brand-50/40 p-3.5 text-xs">
                <p className="font-bold text-ink">
                  {(previewLang === "en"
                    ? preview?.rendered_preview.en.title || titleEn || titleNe
                    : preview?.rendered_preview.ne.title || titleNe) || "—"}
                </p>
                {channels.includes("email") && (
                  <p className="text-[11px] font-medium text-brand-800">
                    Subject:{" "}
                    {(previewLang === "en"
                      ? preview?.rendered_preview.en.email_subject ||
                        emailSubjectEn ||
                        titleEn
                      : preview?.rendered_preview.ne.email_subject ||
                        emailSubjectNe ||
                        titleNe) || "—"}
                  </p>
                )}
                <p className="whitespace-pre-line text-ink/90">
                  {(previewLang === "en"
                    ? preview?.rendered_preview.en.message ||
                      messageEn ||
                      messageNe
                    : preview?.rendered_preview.ne.message || messageNe) ||
                    (isNe
                      ? "सन्देश नमूना यहाँ देखिनेछ..."
                      : "Message preview appears here...")}
                </p>
              </div>
            </div>

            {preview && preview.sample_recipients.length > 0 && (
              <div className="space-y-1.5 border-t border-line pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {isNe ? "नमूना प्राप्तकर्ताहरू" : "Sample Matching Recipients"}
                </p>
                <ul className="space-y-1 text-xs text-muted">
                  {preview.sample_recipients.map((r) => (
                    <li key={r.id} className="flex justify-between gap-2">
                      <span className="truncate font-medium text-ink">
                        {r.name}
                      </span>
                      <span className="shrink-0 font-mono text-[11px]">
                        {r.farmer_code || r.mobile || ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSendOpen}
        title={
          deliveryMode === "schedule"
            ? isNe
              ? "प्रसारण तालिकाबद्ध पुष्टि गर्नुहोस्"
              : "Confirm Scheduled Broadcast"
            : isNe
              ? "बल्क प्रसारण पठाउने पुष्टि गर्नुहोस्"
              : "Confirm Bulk Broadcast Dispatch"
        }
        description={
          isNe
            ? `के तपाईं ${preview?.recipient_count ?? 0} लक्षित प्राप्तकर्ताहरूलाई [${channels.join(", ").toUpperCase()}] मार्फत यो सन्देश ${deliveryMode === "schedule" ? "तालिकाबद्ध गर्न" : "तुरुन्त पठाउन"} निश्चित हुनुहुन्छ?`
            : `Are you sure you want to ${deliveryMode === "schedule" ? "schedule" : "immediately send"} this broadcast across [${channels.join(", ").toUpperCase()}] to ${preview?.recipient_count ?? 0} eligible recipient(s)?`
        }
        confirmLabel={
          deliveryMode === "schedule"
            ? isNe
              ? "तालिकाबद्ध गर्नुहोस्"
              : "Confirm Schedule"
            : isNe
              ? "अहिले पठाउनुहोस्"
              : "Send Broadcast Now"
        }
        cancelLabel={isNe ? "रद्द" : "Cancel"}
        loading={submitting}
        onCancel={() => setConfirmSendOpen(false)}
        onConfirm={() => void executeSubmit()}
      />
    </div>
  );
}
