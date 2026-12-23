"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Copy,
  Package,
  Plus,
  SkipForward,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import type {
  AdminFeedCategory,
  AdminFeedProduct,
  AdminMeasurementUnit,
} from "@/features/admin/feed/types";
import type { PickerAnimalOption, PickerFarmOption } from "@/features/admin/picker-data";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { financeRequest } from "./finance-api";
import { formatMoney, paymentLabel, paymentTone } from "./finance-types";

interface DailySession {
  id: number;
  plan_name: string | null;
  session_date: string;
  session_slot: string;
  custom_session_label: string | null;
  scope: string;
  animal_code: string | null;
  animal_name: string | null;
  animal_group_name: string | null;
  animals_covered: number;
  product_name: string;
  planned_quantity: number;
  actual_quantity: number | null;
  unit_symbol: string | null;
  status: "pending" | "confirmed" | "estimated" | "skipped";
  is_estimated: boolean;
  is_unpriced: boolean;
  total_cost_minor: number | null;
  currency: string;
  skip_reason: string | null;
}

interface SessionsResponse {
  date: string;
  today: string;
  currency: string;
  summary: {
    total: number;
    pending: number;
    confirmed: number;
    estimated: number;
    skipped: number;
    unpriced_confirmed: number;
    confirmed_cost_minor: number;
  };
  sessions: DailySession[];
}

interface FeedingPlanRow {
  id: number;
  name: string;
  scope: string;
  animal_code: string | null;
  animal_name: string | null;
  animal_group_name: string | null;
  eligible_animals_count: number;
  excluded_animals_count: number;
  sessions: string[];
  frequency: string;
  auto_confirm_estimated: boolean;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  items: Array<{
    id: number;
    product_name: string;
    quantity: number;
    unit_symbol: string | null;
    quantity_basis: string;
  }>;
}

interface FeedPurchasesResponse {
  currency: string;
  period_purchase_value_minor: number;
  period_paid_minor: number;
  period_payable_minor: number;
  total_outstanding_payable_minor: number;
  remaining_stock_value_minor: number;
  stock: Array<{
    product_name: string;
    unit_symbol: string;
    purchased_quantity: number;
    consumed_quantity: number;
    remaining_quantity: number;
    weighted_avg_unit_cost_minor: number;
    remaining_stock_value_minor: number;
  }>;
  purchases: Array<{
    id: number;
    product_name: string;
    supplier_name: string | null;
    purchase_date: string;
    quantity: number;
    unit_symbol: string | null;
    total_amount_minor: number;
    paid_amount_minor: number;
    outstanding_minor: number;
    payment_status: string;
  }>;
}

export function FarmerFeedingAutomation({
  mode,
  farms,
  animals,
  products,
  categories,
  units,
  initialFarmCode,
}: {
  mode: "today" | "plans" | "purchases";
  farms: PickerFarmOption[];
  animals: PickerAnimalOption[];
  products: AdminFeedProduct[];
  categories: AdminFeedCategory[];
  units: AdminMeasurementUnit[];
  initialFarmCode?: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();

  const [selectedFarm, setSelectedFarm] = useState(initialFarmCode || farms[0]?.farm_code || "");
  const todayIso = new Date().toISOString().slice(0, 10);
  const [sessionDate, setSessionDate] = useState(todayIso);
  const [qtyOverrides, setQtyOverrides] = useState<Record<number, string>>({});
  const [selectedSessionIds, setSelectedSessionIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Ad-hoc feeding modal
  const [adhocOpen, setAdhocOpen] = useState(false);
  const [adhocSlot, setAdhocSlot] = useState("morning");
  const [adhocScope, setAdhocScope] = useState<"farm" | "animal" | "selected_animals">("farm");
  const [adhocAnimalCode, setAdhocAnimalCode] = useState("");
  const [adhocProductId, setAdhocProductId] = useState("");
  const [adhocCustomName, setAdhocCustomName] = useState("");
  const [adhocCategoryId, setAdhocCategoryId] = useState(String(categories[0]?.id ?? ""));
  const [adhocQty, setAdhocQty] = useState("");
  const [adhocUnitId, setAdhocUnitId] = useState(String(units[0]?.id ?? ""));

  // Plan modal
  const [planOpen, setPlanOpen] = useState(false);
  const [planName, setPlanName] = useState("");
  const [planScope, setPlanScope] = useState<"farm" | "animal" | "selected_animals">("farm");
  const [planAnimalCode, setPlanAnimalCode] = useState("");
  const [planSelectedAnimalCodes, setPlanSelectedAnimalCodes] = useState<string[]>([]);
  const [planSessions, setPlanSessions] = useState<string[]>(["morning", "evening"]);
  const [planFrequency, setPlanFrequency] = useState<"daily" | "alternate_days">("daily");
  const [planStartDate, setPlanStartDate] = useState(todayIso);
  const [planEndDate, setPlanEndDate] = useState("");
  const [planProductId, setPlanProductId] = useState("");
  const [planCustomName, setPlanCustomName] = useState("");
  const [planCategoryId, setPlanCategoryId] = useState(String(categories[0]?.id ?? ""));
  const [planQty, setPlanQty] = useState("");
  const [planUnitId, setPlanUnitId] = useState(String(units[0]?.id ?? ""));
  const [planQtyBasis, setPlanQtyBasis] = useState<"total" | "per_animal">("total");
  const [planOverlapWarning, setPlanOverlapWarning] = useState<string | null>(null);

  // Purchase modal
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [purProductId, setPurProductId] = useState("");
  const [purCustomName, setPurCustomName] = useState("");
  const [purCategoryId, setPurCategoryId] = useState(String(categories[0]?.id ?? ""));
  const [purSupplier, setPurSupplier] = useState("");
  const [purDate, setPurDate] = useState(todayIso);
  const [purQty, setPurQty] = useState("");
  const [purUnitId, setPurUnitId] = useState(String(units[0]?.id ?? ""));
  const [purTotal, setPurTotal] = useState("");
  const [purPayStatus, setPurPayStatus] = useState<"paid" | "partial" | "unpaid">("paid");
  const [purPaid, setPurPaid] = useState("");

  useEffect(() => {
    if (!selectedFarm && farms.length > 0) setSelectedFarm(farms[0].farm_code);
  }, [farms, selectedFarm]);

  const farmAnimals = useMemo(
    () =>
      animals.filter(
        (a) => a.farm_code === selectedFarm && (a.animal_status === "active" || !a.animal_status),
      ),
    [animals, selectedFarm],
  );

  const sessionsQuery = useQuery({
    queryKey: ["feeding-sessions", selectedFarm, sessionDate],
    enabled: mode === "today" && Boolean(selectedFarm),
    queryFn: async () => {
      const res = await financeRequest<SessionsResponse>(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions?date=${encodeURIComponent(sessionDate)}`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  const plansQuery = useQuery({
    queryKey: ["feeding-plans", selectedFarm],
    enabled: mode === "plans" && Boolean(selectedFarm),
    queryFn: async () => {
      const res = await financeRequest<FeedingPlanRow[]>(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  const purchasesQuery = useQuery({
    queryKey: ["feed-purchases", selectedFarm],
    enabled: mode === "purchases" && Boolean(selectedFarm),
    queryFn: async () => {
      const res = await financeRequest<FeedPurchasesResponse>(
        `/farms/${encodeURIComponent(selectedFarm)}/feed-purchases`,
      );
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  async function confirmOne(session: DailySession) {
    setBusy(true);
    try {
      const override = qtyOverrides[session.id];
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/${session.id}/confirm`,
        "POST",
        override ? { actual_quantity: Number(override) } : {},
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setSelectedSessionIds((prev) => prev.filter((id) => id !== session.id));
      setFeedback({ tone: "success", text: isNe ? "दाना खुवाइएको पुष्टि भयो।" : "Feeding confirmed." });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function confirmBulk() {
    if (selectedSessionIds.length === 0) return;
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/bulk-confirm`,
        "POST",
        { session_ids: selectedSessionIds, quantities: qtyOverrides },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setSelectedSessionIds([]);
      setFeedback({ tone: "success", text: isNe ? "छानिएका सत्रहरू पुष्टि भए।" : "Selected sessions confirmed." });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function skipOne(session: DailySession) {
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/${session.id}/skip`,
        "POST",
        { reason: isNe ? "किसानद्वारा छोडियो" : "Skipped by farmer" },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setSelectedSessionIds((prev) => prev.filter((id) => id !== session.id));
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function copyYesterday() {
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/copy-previous`,
        "POST",
        { target_date: sessionDate, confirm_immediately: false },
      );
      if (!res.success) {
        setFeedback({ tone: "warning", text: res.message });
        return;
      }
      setFeedback({
        tone: "success",
        text: isNe ? "अघिल्लो दिनको दाना अभिलेख कपी गरियो।" : "Previous day's feeding records copied.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function saveAdhoc() {
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/adhoc`,
        "POST",
        {
          session_key: crypto.randomUUID(),
          session_date: sessionDate,
          session_slot: adhocSlot,
          scope: adhocScope,
          animal_code: adhocScope === "animal" ? adhocAnimalCode || farmAnimals[0]?.animal_code : undefined,
          feed_product_id: adhocProductId ? Number(adhocProductId) : undefined,
          feed_name: !adhocProductId ? adhocCustomName : undefined,
          category_id: !adhocProductId ? Number(adhocCategoryId) : undefined,
          quantity: Number(adhocQty),
          measurement_unit_id: Number(adhocUnitId),
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setAdhocOpen(false);
      setAdhocQty("");
      setAdhocCustomName("");
      setFeedback({ tone: "success", text: isNe ? "अतिरिक्त दाना दर्ता भयो।" : "Additional feeding recorded." });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function savePlan(allowOverlap = false) {
    setBusy(true);
    setPlanOverlapWarning(null);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans`,
        "POST",
        {
          plan_key: crypto.randomUUID(),
          name: planName,
          scope: planScope,
          animal_code: planScope === "animal" ? planAnimalCode || farmAnimals[0]?.animal_code : undefined,
          selected_animal_codes: planScope === "selected_animals" ? planSelectedAnimalCodes : undefined,
          sessions: planSessions,
          frequency: planFrequency,
          start_date: planStartDate,
          end_date: planEndDate || undefined,
          allow_overlap: allowOverlap,
          items: [
            {
              feed_product_id: planProductId ? Number(planProductId) : undefined,
              feed_name: !planProductId ? planCustomName : undefined,
              category_id: !planProductId ? Number(planCategoryId) : undefined,
              quantity: Number(planQty),
              measurement_unit_id: Number(planUnitId),
              quantity_basis: planQtyBasis,
            },
          ],
        },
      );
      if (res.status === 409) {
        setPlanOverlapWarning(res.message);
        return;
      }
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPlanOpen(false);
      setPlanName("");
      setPlanQty("");
      setFeedback({ tone: "success", text: isNe ? "दाना तालिका सुरक्षित भयो।" : "Feeding plan saved." });
      await queryClient.invalidateQueries({ queryKey: ["feeding-plans"] });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function togglePlanActive(plan: FeedingPlanRow) {
    setBusy(true);
    try {
      await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans/${plan.id}`,
        "PATCH",
        { is_active: !plan.is_active },
      );
      await queryClient.invalidateQueries({ queryKey: ["feeding-plans"] });
    } finally {
      setBusy(false);
    }
  }

  async function savePurchase() {
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feed-purchases`,
        "POST",
        {
          purchase_key: crypto.randomUUID(),
          feed_product_id: purProductId ? Number(purProductId) : undefined,
          product_name: !purProductId ? purCustomName : undefined,
          category_id: !purProductId ? Number(purCategoryId) : undefined,
          supplier_name: purSupplier || undefined,
          purchase_date: purDate,
          quantity: Number(purQty),
          measurement_unit_id: Number(purUnitId),
          total_amount: Number(purTotal),
          payment_status: purPayStatus,
          paid_amount: purPayStatus === "partial" ? Number(purPaid) : undefined,
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPurchaseOpen(false);
      setPurQty("");
      setPurTotal("");
      setPurCustomName("");
      setFeedback({ tone: "success", text: isNe ? "दाना खरिद सुरक्षित भयो।" : "Feed purchase recorded." });
      await queryClient.invalidateQueries({ queryKey: ["feed-purchases"] });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  if (farms.length === 0) {
    return (
      <Alert tone="info">
        {isNe ? "पहिले फार्म दर्ता गर्नुहोस्।" : "Register a farm first to manage feeding plans and purchases."}
      </Alert>
    );
  }

  const headerTitle =
    mode === "today"
      ? isNe
        ? "आजको दाना"
        : "Today's Feeding"
      : mode === "plans"
        ? isNe
          ? "दाना तालिका"
          : "Feeding Plans"
        : isNe
          ? "दाना खरिद"
          : "Feed Purchases";

  const headerDesc =
    mode === "today"
      ? isNe
        ? "दैनिक दाना सत्रहरू एक क्लिकमा पुष्टि वा समायोजन गर्नुहोस्।"
        : "Confirm, adjust, skip, or copy daily feeding sessions in one click."
      : mode === "plans"
        ? isNe
          ? "पुनः प्रयोग गर्न मिल्ने दैनिक दाना तालिकाहरू बनाउनुहोस्।"
          : "Create reusable feeding schedules for your farm, groups, or animals."
        : isNe
          ? "दाना, सप्लिमेन्ट र घाँस खरिद तथा बाँकी मौज्दात व्यवस्थापन गर्नुहोस्।"
          : "Record feed, supplement, and forage purchases and track remaining stock.";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={headerTitle}
        description={headerDesc}
      />
      {feedback && (
        <Alert tone={feedback.tone}>
          <div className="flex items-center justify-between gap-2">
            <span>{feedback.text}</span>
            <button type="button" className="text-xs underline" onClick={() => setFeedback(null)}>
              {isNe ? "बन्द" : "Dismiss"}
            </button>
          </div>
        </Alert>
      )}

      {/* TAB 1: TODAY'S FEEDING */}
      {mode === "today" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            <div className="flex flex-wrap items-end gap-3">
              {farms.length > 1 && (
                <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-today">
                  <Select id="auto-farm-today" value={selectedFarm} onChange={(e) => setSelectedFarm(e.target.value)}>
                    {farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name} ({f.farm_code})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}
              <FormField label={isNe ? "मिति" : "Feeding Date"} htmlFor="sess-date">
                <Input
                  id="sess-date"
                  type="date"
                  max={todayIso}
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedSessionIds.length > 0 && (
                <Button size="sm" onClick={confirmBulk} loading={busy}>
                  <CheckCheck className="size-4" />
                  {isNe ? `छानिएका पुष्टि (${selectedSessionIds.length})` : `Confirm Selected (${selectedSessionIds.length})`}
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={copyYesterday} loading={busy}>
                <Copy className="size-4" />
                {isNe ? "अघिल्लो दिन कपी" : "Copy Previous Day"}
              </Button>
              <Button size="sm" onClick={() => setAdhocOpen(true)}>
                <Plus className="size-4" />
                {isNe ? "अतिरिक्त दाना थप्नुहोस्" : "Additional Feeding"}
              </Button>
            </div>
          </Card>

          {sessionsQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "आजको दाना तालिका लोड हुँदैछ..." : "Loading today's feeding sessions..."}
            </Card>
          ) : sessionsQuery.data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                <StatCard label={isNe ? "बाँकी सत्र" : "Pending"} value={sessionsQuery.data.summary.pending} tone="amber" />
                <StatCard label={isNe ? "पुष्टि भएको" : "Confirmed"} value={sessionsQuery.data.summary.confirmed} tone="green" />
                <StatCard label={isNe ? "छोडिएको" : "Skipped"} value={sessionsQuery.data.summary.skipped} tone="slate" />
                <StatCard
                  label={isNe ? "पुष्टि उपभोग लागत" : "Confirmed Cost"}
                  value={formatMoney(sessionsQuery.data.summary.confirmed_cost_minor, sessionsQuery.data.currency, isNe)}
                  tone="green"
                />
              </div>

              {sessionsQuery.data.sessions.length === 0 ? (
                <Card className="p-6 text-center text-sm text-muted">
                  {isNe
                    ? "यस मितिका लागि कुनै तालिकाबद्ध दाना सत्र छैन। 'दाना तालिका' बनाउनुहोस् वा 'अतिरिक्त दाना थप्नुहोस्'।"
                    : "No scheduled feeding sessions for this date. Create a Feeding Plan or add an Additional Feeding."}
                </Card>
              ) : (
                <div className="space-y-2">
                  {sessionsQuery.data.sessions.map((s) => {
                    const isPending = s.status === "pending" || s.status === "estimated";
                    const checked = selectedSessionIds.includes(s.id);
                    return (
                      <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="flex items-start gap-3">
                          {isPending && (
                            <input
                              type="checkbox"
                              className="mt-1 size-4 accent-brand-600"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedSessionIds((prev) =>
                                  e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id),
                                )
                              }
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-ink">{s.product_name}</span>
                              <Badge tone="brand">{s.custom_session_label || s.session_slot}</Badge>
                              <Badge
                                tone={
                                  s.status === "confirmed"
                                    ? "success"
                                    : s.status === "skipped"
                                      ? "neutral"
                                      : "warning"
                                }
                              >
                                {s.status}
                              </Badge>
                              {s.is_unpriced && (
                                <Badge tone="info">{isNe ? "मूल्य उपलब्ध छैन" : "Unpriced"}</Badge>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-muted">
                              {s.plan_name ? `${s.plan_name} · ` : ""}
                              {s.animal_name || s.animal_code || s.animal_group_name || (isNe ? "सम्पूर्ण फार्म" : "Entire Farm")}
                              {s.animals_covered > 0 ? ` (${s.animals_covered} ${isNe ? "पशु" : "animals"})` : ""}
                              {s.total_cost_minor !== null
                                ? ` · ${formatMoney(s.total_cost_minor, s.currency, isNe)}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isPending ? (
                            <>
                              <div className="w-24">
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  value={qtyOverrides[s.id] ?? String(s.actual_quantity ?? s.planned_quantity)}
                                  onChange={(e) =>
                                    setQtyOverrides((prev) => ({ ...prev, [s.id]: e.target.value }))
                                  }
                                />
                              </div>
                              <span className="text-xs font-medium text-muted">{s.unit_symbol}</span>
                              <Button size="sm" onClick={() => confirmOne(s)} loading={busy}>
                                <Check className="size-4" />
                                {isNe ? "पुष्टि" : "Confirm"}
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => skipOne(s)} loading={busy}>
                                <SkipForward className="size-4" />
                                {isNe ? "छोड्नुहोस्" : "Skip"}
                              </Button>
                            </>
                          ) : (
                            <span className="text-sm font-semibold text-ink">
                              {s.actual_quantity ?? s.planned_quantity} {s.unit_symbol}
                            </span>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* TAB 2: FEEDING PLANS */}
      {mode === "plans" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            {farms.length > 1 ? (
              <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-plans">
                <Select id="auto-farm-plans" value={selectedFarm} onChange={(e) => setSelectedFarm(e.target.value)}>
                  {farms.map((f) => (
                    <option key={f.farm_code} value={f.farm_code}>
                      {f.farm_name} ({f.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : <div />}
            <Button size="sm" onClick={() => setPlanOpen(true)}>
              <Plus className="size-4" />
              {isNe ? "नयाँ दाना तालिका" : "Create Feeding Plan"}
            </Button>
          </Card>
          {plansQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "तालिकाहरू लोड हुँदैछन्..." : "Loading feeding plans..."}
            </Card>
          ) : (plansQuery.data?.length ?? 0) === 0 ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "कुनै दाना तालिका छैन। दैनिक पुष्टि सहज बनाउन तालिका बनाउनुहोस्।" : "No feeding plans yet. Create a reusable plan to auto-prepare daily feedings."}
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {plansQuery.data!.map((p) => (
                <Card key={p.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-ink">{p.name}</h3>
                      <p className="text-xs text-muted">
                        {p.scope} · {p.sessions.join(", ")} · {p.frequency} · {p.eligible_animals_count}{" "}
                        {isNe ? "सक्रिय पशु" : "eligible animals"}
                        {p.excluded_animals_count > 0
                          ? ` (${p.excluded_animals_count} ${isNe ? "हटाइएका" : "excluded"})`
                          : ""}
                      </p>
                    </div>
                    <Badge tone={p.is_active ? "success" : "neutral"}>
                      {p.is_active ? (isNe ? "सक्रिय" : "Active") : isNe ? "निष्क्रिय" : "Inactive"}
                    </Badge>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {p.items.map((item) => (
                      <li key={item.id} className="flex justify-between rounded bg-canvas px-2.5 py-1">
                        <span>{item.product_name}</span>
                        <span className="font-semibold">
                          {item.quantity} {item.unit_symbol} ({item.quantity_basis})
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between pt-1 text-xs text-muted">
                    <span>
                      {formatBusinessDate(p.start_date, locale)} →{" "}
                      {p.end_date ? formatBusinessDate(p.end_date, locale) : isNe ? "निरन्तर" : "Ongoing"}
                    </span>
                    <Button size="sm" variant="outline" onClick={() => togglePlanActive(p)} loading={busy}>
                      {p.is_active ? (isNe ? "रोक्नुहोस्" : "Pause") : isNe ? "सक्रिय गर्नुहोस्" : "Activate"}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FEED PURCHASES */}
      {mode === "purchases" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            {farms.length > 1 ? (
              <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-pur">
                <Select id="auto-farm-pur" value={selectedFarm} onChange={(e) => setSelectedFarm(e.target.value)}>
                  {farms.map((f) => (
                    <option key={f.farm_code} value={f.farm_code}>
                      {f.farm_name} ({f.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : <div />}
            <Button size="sm" onClick={() => setPurchaseOpen(true)}>
              <Package className="size-4" />
              {isNe ? "दाना खरिद दर्ता गर्नुहोस्" : "Record Feed Purchase"}
            </Button>
          </Card>
          {purchasesQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "खरिद विवरण लोड हुँदैछ..." : "Loading feed purchases and stock..."}
            </Card>
          ) : purchasesQuery.data ? (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                <StatCard
                  label={isNe ? "कुल खरिद मूल्य" : "Purchase Value"}
                  value={formatMoney(purchasesQuery.data.period_purchase_value_minor, purchasesQuery.data.currency, isNe)}
                  tone="slate"
                />
                <StatCard
                  label={isNe ? "तिरेको रकम" : "Paid"}
                  value={formatMoney(purchasesQuery.data.period_paid_minor, purchasesQuery.data.currency, isNe)}
                  tone="green"
                />
                <StatCard
                  label={isNe ? "तिर्न बाँकी" : "Payable"}
                  value={formatMoney(purchasesQuery.data.total_outstanding_payable_minor, purchasesQuery.data.currency, isNe)}
                  tone="red"
                />
                <StatCard
                  label={isNe ? "बाँकी मौज्दात मूल्य" : "Remaining Stock Value"}
                  value={formatMoney(purchasesQuery.data.remaining_stock_value_minor, purchasesQuery.data.currency, isNe)}
                  tone="green"
                />
              </div>

              {purchasesQuery.data.stock.length > 0 && (
                <Card className="overflow-x-auto p-4">
                  <h3 className="mb-2 text-sm font-bold text-ink">
                    {isNe ? "बाँकी मौज्दात र औसत लागत" : "Remaining Stock & Weighted-Average Cost"}
                  </h3>
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "उत्पादन" : "Product"}</th>
                        <th className="py-2 pr-3">{isNe ? "खरिद" : "Purchased"}</th>
                        <th className="py-2 pr-3">{isNe ? "उपभोग" : "Consumed"}</th>
                        <th className="py-2 pr-3">{isNe ? "बाँकी" : "Remaining"}</th>
                        <th className="py-2 text-right">{isNe ? "औसत दर" : "Avg Cost"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {purchasesQuery.data.stock.map((st, idx) => (
                        <tr key={`${st.product_name}-${idx}`}>
                          <td className="py-2 pr-3 font-medium">{st.product_name}</td>
                          <td className="py-2 pr-3">{st.purchased_quantity} {st.unit_symbol}</td>
                          <td className="py-2 pr-3">{st.consumed_quantity} {st.unit_symbol}</td>
                          <td className="py-2 pr-3 font-semibold text-brand-700">{st.remaining_quantity} {st.unit_symbol}</td>
                          <td className="py-2 text-right">
                            {formatMoney(st.weighted_avg_unit_cost_minor, purchasesQuery.data.currency, isNe)} / {st.unit_symbol}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              )}

              <Card className="overflow-x-auto p-4">
                <h3 className="mb-2 text-sm font-bold text-ink">
                  {isNe ? "खरिद इतिहास" : "Purchase History"}
                </h3>
                {purchasesQuery.data.purchases.length === 0 ? (
                  <p className="py-4 text-sm text-muted">
                    {isNe ? "अहिलेसम्म कुनै दाना खरिद दर्ता भएको छैन।" : "No feed purchases recorded yet."}
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "मिति" : "Date"}</th>
                        <th className="py-2 pr-3">{isNe ? "उत्पादन / आपूर्तिकर्ता" : "Product / Supplier"}</th>
                        <th className="py-2 pr-3">{isNe ? "परिमाण" : "Qty"}</th>
                        <th className="py-2 pr-3">{isNe ? "भुक्तानी" : "Status"}</th>
                        <th className="py-2 text-right">{isNe ? "रकम" : "Amount"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {purchasesQuery.data.purchases.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-3">{formatBusinessDate(p.purchase_date, locale)}</td>
                          <td className="py-2 pr-3">
                            <p className="font-medium">{p.product_name}</p>
                            {p.supplier_name && <p className="text-xs text-muted">{p.supplier_name}</p>}
                          </td>
                          <td className="py-2 pr-3">{p.quantity} {p.unit_symbol}</td>
                          <td className="py-2 pr-3">
                            <Badge tone={paymentTone(p.payment_status)}>
                              {paymentLabel(p.payment_status, isNe)}
                            </Badge>
                          </td>
                          <td className="py-2 text-right font-semibold">
                            {formatMoney(p.total_amount_minor, purchasesQuery.data.currency, isNe)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* Additional Feeding Modal */}
      <Dialog open={adhocOpen} onClose={() => setAdhocOpen(false)} title={isNe ? "अतिरिक्त दाना थप्नुहोस्" : "Record Additional Feeding"}>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "समय" : "Session"} htmlFor="ah-slot">
              <Select id="ah-slot" value={adhocSlot} onChange={(e) => setAdhocSlot(e.target.value)}>
                <option value="morning">{isNe ? "बिहान" : "Morning"}</option>
                <option value="afternoon">{isNe ? "दिउँसो" : "Afternoon"}</option>
                <option value="evening">{isNe ? "बेलुका" : "Evening"}</option>
                <option value="custom">{isNe ? "अन्य" : "Custom"}</option>
              </Select>
            </FormField>
            <FormField label={isNe ? "क्षेत्र" : "Scope"} htmlFor="ah-scope">
              <Select id="ah-scope" value={adhocScope} onChange={(e) => setAdhocScope(e.target.value as "farm" | "animal")}>
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
              </Select>
            </FormField>
          </div>
          {adhocScope === "animal" && (
            <FormField label={isNe ? "पशु" : "Animal"} htmlFor="ah-animal">
              <Select id="ah-animal" value={adhocAnimalCode} onChange={(e) => setAdhocAnimalCode(e.target.value)}>
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>
                    {a.animal_name || a.animal_code}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          <FormField label={isNe ? "उत्पादन (कैटलग)" : "Catalog Product"} htmlFor="ah-prod">
            <Select id="ah-prod" value={adhocProductId} onChange={(e) => setAdhocProductId(e.target.value)}>
              <option value="">{isNe ? "-- स्थानीय / अन्य --" : "-- Local / Custom --"}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {isNe ? p.product_name_ne || p.product_name : p.product_name}
                </option>
              ))}
            </Select>
          </FormField>
          {!adhocProductId && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={isNe ? "दानाको नाम" : "Feed Name"} htmlFor="ah-name" required>
                <Input id="ah-name" value={adhocCustomName} onChange={(e) => setAdhocCustomName(e.target.value)} />
              </FormField>
              <FormField label={isNe ? "प्रकार" : "Category"} htmlFor="ah-cat">
                <Select id="ah-cat" value={adhocCategoryId} onChange={(e) => setAdhocCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{isNe ? c.name_ne : c.name_en}</option>
                  ))}
                </Select>
              </FormField>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor="ah-qty" required>
              <Input id="ah-qty" type="number" step="0.01" min="0.01" value={adhocQty} onChange={(e) => setAdhocQty(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "एकाइ" : "Unit"} htmlFor="ah-unit">
              <Select id="ah-unit" value={adhocUnitId} onChange={(e) => setAdhocUnitId(e.target.value)}>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.unit_symbol} ({isNe ? u.unit_name_ne : u.unit_name_en})</option>
                ))}
              </Select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAdhocOpen(false)}>{isNe ? "रद्द" : "Cancel"}</Button>
            <Button onClick={saveAdhoc} loading={busy}>{isNe ? "दर्ता र पुष्टि" : "Save & Confirm"}</Button>
          </div>
        </div>
      </Dialog>

      {/* Create Feeding Plan Modal */}
      <Dialog open={planOpen} onClose={() => setPlanOpen(false)} title={isNe ? "नयाँ दाना तालिका" : "Create Feeding Plan"}>
        <div className="space-y-3">
          {planOverlapWarning && (
            <Alert tone="warning">
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="size-4" />
                  {planOverlapWarning}
                </p>
                <Button size="sm" onClick={() => savePlan(true)} loading={busy}>
                  {isNe ? "हो, यो तालिका पनि सुरक्षित गर्नुहोस्" : "Save Anyway"}
                </Button>
              </div>
            </Alert>
          )}
          <FormField label={isNe ? "तालिकाको नाम" : "Plan Name"} htmlFor="pl-name" required>
            <Input id="pl-name" value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder={isNe ? "जस्तै: दुधालु गाई बिहान-बेलुका दाना" : "e.g. Lactating Herd Daily Ration"} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "लागू हुने" : "Scope"} htmlFor="pl-scope">
              <Select id="pl-scope" value={planScope} onChange={(e) => setPlanScope(e.target.value as "farm" | "animal" | "selected_animals")}>
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
                <option value="selected_animals">{isNe ? "छानिएका पशुहरू" : "Selected Animals"}</option>
              </Select>
            </FormField>
            <FormField label={isNe ? "आवृत्ति" : "Frequency"} htmlFor="pl-freq">
              <Select id="pl-freq" value={planFrequency} onChange={(e) => setPlanFrequency(e.target.value as "daily" | "alternate_days")}>
                <option value="daily">{isNe ? "दैनिक" : "Daily"}</option>
                <option value="alternate_days">{isNe ? "एक दिन बिराएर" : "Alternate Days"}</option>
              </Select>
            </FormField>
          </div>
          {planScope === "animal" && (
            <FormField label={isNe ? "पशु" : "Animal"} htmlFor="pl-animal">
              <Select id="pl-animal" value={planAnimalCode} onChange={(e) => setPlanAnimalCode(e.target.value)}>
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>{a.animal_name || a.animal_code}</option>
                ))}
              </Select>
            </FormField>
          )}
          {planScope === "selected_animals" && (
            <div className="max-h-28 overflow-y-auto rounded-lg border border-line p-2 space-y-1">
              {farmAnimals.map((a) => (
                <label key={a.animal_code} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={planSelectedAnimalCodes.includes(a.animal_code)}
                    onChange={(e) =>
                      setPlanSelectedAnimalCodes((prev) =>
                        e.target.checked ? [...prev, a.animal_code] : prev.filter((c) => c !== a.animal_code),
                      )
                    }
                  />
                  <span>{a.animal_name || a.animal_code}</span>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-3 text-sm">
            {(["morning", "afternoon", "evening"] as const).map((slot) => (
              <label key={slot} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={planSessions.includes(slot)}
                  onChange={(e) =>
                    setPlanSessions((prev) =>
                      e.target.checked ? [...prev, slot] : prev.filter((s) => s !== slot),
                    )
                  }
                />
                <span className="capitalize">{slot}</span>
              </label>
            ))}
          </div>
          <FormField label={isNe ? "उत्पादन (कैटलग)" : "Catalog Product"} htmlFor="pl-prod">
            <Select id="pl-prod" value={planProductId} onChange={(e) => setPlanProductId(e.target.value)}>
              <option value="">{isNe ? "-- स्थानीय / अन्य --" : "-- Local / Custom --"}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{isNe ? p.product_name_ne || p.product_name : p.product_name}</option>
              ))}
            </Select>
          </FormField>
          {!planProductId && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={isNe ? "दानाको नाम" : "Feed Name"} htmlFor="pl-cname" required>
                <Input id="pl-cname" value={planCustomName} onChange={(e) => setPlanCustomName(e.target.value)} />
              </FormField>
              <FormField label={isNe ? "प्रकार" : "Category"} htmlFor="pl-cat">
                <Select id="pl-cat" value={planCategoryId} onChange={(e) => setPlanCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{isNe ? c.name_ne : c.name_en}</option>
                  ))}
                </Select>
              </FormField>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor="pl-qty" required>
              <Input id="pl-qty" type="number" step="0.01" min="0.01" value={planQty} onChange={(e) => setPlanQty(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "एकाइ" : "Unit"} htmlFor="pl-unit">
              <Select id="pl-unit" value={planUnitId} onChange={(e) => setPlanUnitId(e.target.value)}>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.unit_symbol}</option>
                ))}
              </Select>
            </FormField>
            <FormField label={isNe ? "आधार" : "Basis"} htmlFor="pl-basis">
              <Select id="pl-basis" value={planQtyBasis} onChange={(e) => setPlanQtyBasis(e.target.value as "total" | "per_animal")}>
                <option value="total">{isNe ? "जम्मा" : "Total"}</option>
                <option value="per_animal">{isNe ? "प्रति पशु" : "Per Animal"}</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "सुरु मिति" : "Start Date"} htmlFor="pl-start" required>
              <Input id="pl-start" type="date" value={planStartDate} onChange={(e) => setPlanStartDate(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "अन्त्य मिति" : "End Date"} htmlFor="pl-end">
              <Input id="pl-end" type="date" value={planEndDate} onChange={(e) => setPlanEndDate(e.target.value)} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPlanOpen(false)}>{isNe ? "रद्द" : "Cancel"}</Button>
            <Button onClick={() => savePlan(false)} loading={busy}>{isNe ? "तालिका सुरक्षित" : "Save Plan"}</Button>
          </div>
        </div>
      </Dialog>

      {/* Record Feed Purchase Modal */}
      <Dialog open={purchaseOpen} onClose={() => setPurchaseOpen(false)} title={isNe ? "दाना खरिद दर्ता" : "Record Feed Purchase"}>
        <div className="space-y-3">
          <FormField label={isNe ? "उत्पादन (कैटलग)" : "Catalog Product"} htmlFor="pu-prod">
            <Select id="pu-prod" value={purProductId} onChange={(e) => setPurProductId(e.target.value)}>
              <option value="">{isNe ? "-- स्थानीय / अन्य --" : "-- Local / Custom --"}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{isNe ? p.product_name_ne || p.product_name : p.product_name}</option>
              ))}
            </Select>
          </FormField>
          {!purProductId && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={isNe ? "उत्पादन नाम" : "Product Name"} htmlFor="pu-name" required>
                <Input id="pu-name" value={purCustomName} onChange={(e) => setPurCustomName(e.target.value)} />
              </FormField>
              <FormField label={isNe ? "प्रकार" : "Category"} htmlFor="pu-cat">
                <Select id="pu-cat" value={purCategoryId} onChange={(e) => setPurCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{isNe ? c.name_ne : c.name_en}</option>
                  ))}
                </Select>
              </FormField>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "आपूर्तिकर्ता" : "Supplier"} htmlFor="pu-sup">
              <Input id="pu-sup" value={purSupplier} onChange={(e) => setPurSupplier(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "खरिद मिति" : "Purchase Date"} htmlFor="pu-date" required>
              <Input id="pu-date" type="date" max={todayIso} value={purDate} onChange={(e) => setPurDate(e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label={isNe ? "परिमाण" : "Quantity"} htmlFor="pu-qty" required>
              <Input id="pu-qty" type="number" step="0.01" min="0.01" value={purQty} onChange={(e) => setPurQty(e.target.value)} />
            </FormField>
            <FormField label={isNe ? "एकाइ" : "Unit"} htmlFor="pu-unit">
              <Select id="pu-unit" value={purUnitId} onChange={(e) => setPurUnitId(e.target.value)}>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.unit_symbol}</option>
                ))}
              </Select>
            </FormField>
            <FormField label={isNe ? "जम्मा मूल्य" : "Total Price"} htmlFor="pu-total" required>
              <Input id="pu-total" type="number" step="0.01" min="0.01" value={purTotal} onChange={(e) => setPurTotal(e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "भुक्तानी स्थिति" : "Payment Status"} htmlFor="pu-st">
              <Select id="pu-st" value={purPayStatus} onChange={(e) => setPurPayStatus(e.target.value as "paid" | "partial" | "unpaid")}>
                <option value="paid">{isNe ? "भुक्तानी भयो" : "Paid"}</option>
                <option value="partial">{isNe ? "आंशिक" : "Partial"}</option>
                <option value="unpaid">{isNe ? "बाँकी" : "Unpaid"}</option>
              </Select>
            </FormField>
            {purPayStatus === "partial" && (
              <FormField label={isNe ? "तिरेको रकम" : "Paid Amount"} htmlFor="pu-paid">
                <Input id="pu-paid" type="number" step="0.01" min="0" value={purPaid} onChange={(e) => setPurPaid(e.target.value)} />
              </FormField>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPurchaseOpen(false)}>{isNe ? "रद्द" : "Cancel"}</Button>
            <Button onClick={savePurchase} loading={busy}>{isNe ? "सुरक्षित गर्नुहोस्" : "Save Purchase"}</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
