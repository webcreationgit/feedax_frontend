"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Copy,
  Eye,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Power,
  SkipForward,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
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

import { compatibleUnitsForProduct } from "./compatible-units";
import {
  FeedProductSelector,
  type SelectedFeedProduct,
} from "./feed-product-selector";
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
  eligible_animal_ids?: number[];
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
  animal_group_id?: number | null;
  animal_group_name: string | null;
  selected_animal_ids?: number[];
  custom_session_label?: string | null;
  notes?: string | null;
  end_date: string | null;
  eligible_animals_count: number;
  excluded_animals_count: number;
  sessions: string[];
  frequency: string;
  days_of_week?: number[];
  auto_confirm_estimated: boolean;
  start_date: string;
  is_active: boolean;
  items: Array<{
    id: number;
    feed_product_id?: number | null;
    category_id?: number | null;
    product_name: string;
    quantity: number;
    measurement_unit_id?: number;
    unit_symbol: string | null;
    quantity_basis: string;
  }>;
}

interface PurchaseLineItem {
  id: number;
  purchase_reference: string;
  feed_product_id?: number | null;
  measurement_unit_id?: number;
  product_name: string;
  product_type?: string;
  supplier_name: string | null;
  invoice_reference?: string | null;
  purchase_date: string;
  quantity: number;
  unit_symbol: string | null;
  unit_price_minor: number;
  discount_minor: number;
  total_amount_minor: number;
  paid_amount_minor: number;
  outstanding_minor: number;
  payment_status: string;
  currency: string;
}

interface PurchaseBatchRow {
  purchase_reference: string;
  first_id: number;
  purchase_date: string;
  supplier_name: string | null;
  invoice_reference: string | null;
  items_count: number;
  subtotal_minor: number;
  discount_minor: number;
  additional_charges_minor: number;
  total_amount_minor: number;
  paid_amount_minor: number;
  outstanding_minor: number;
  payment_status: string;
  currency: string;
  notes: string | null;
  items: PurchaseLineItem[];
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
  purchases: PurchaseLineItem[];
  purchase_batches?: PurchaseBatchRow[];
}

interface PurchaseFormLine extends SelectedFeedProduct {
  quantity: string;
  measurement_unit_id: string;
}

export function FarmerFeedingAutomation({
  mode,
  farms,
  animals,
  products,
  categories,
  units,
  initialFarmCode,
  initialPurchaseOpen = false,
  timeZone = "Asia/Kathmandu",
}: {
  mode: "today" | "records" | "plans" | "purchases";
  farms: PickerFarmOption[];
  animals: PickerAnimalOption[];
  products: AdminFeedProduct[];
  categories: AdminFeedCategory[];
  units: AdminMeasurementUnit[];
  initialFarmCode?: string;
  initialPurchaseOpen?: boolean;
  timeZone?: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const queryClient = useQueryClient();

  const sessionMode = mode === "today" || mode === "records";
  const sessionLabel = (slot: string) =>
    slot === "morning"
      ? isNe
        ? "बिहान"
        : "Morning"
      : slot === "afternoon"
        ? isNe
          ? "दिउँसो"
          : "Afternoon"
        : slot === "evening"
          ? isNe
            ? "बेलुका"
            : "Evening"
          : slot === "custom"
            ? isNe
              ? "अन्य"
              : "Custom"
            : slot;

  const scopeLabel = (scope: string) =>
    scope === "farm"
      ? isNe
        ? "सम्पूर्ण फार्म"
        : "Entire farm"
      : scope === "animal"
        ? isNe
          ? "एक पशु"
          : "One animal"
        : scope === "selected_animals"
          ? isNe
            ? "छानिएका पशु"
            : "Selected animals"
          : scope === "group"
            ? isNe
              ? "पशु समूह"
              : "Animal group"
            : scope;

  const frequencyLabel = (freq: string) =>
    freq === "daily"
      ? isNe
        ? "दैनिक"
        : "Daily"
      : freq === "alternate_days"
        ? isNe
          ? "एक दिन बिराएर"
          : "Alternate days"
        : freq === "custom_days"
          ? isNe
            ? "छानिएका वार"
            : "Selected weekdays"
          : freq;

  const quantityBasisLabel = (basis: string) =>
    basis === "per_animal" ? (isNe ? "प्रति पशु" : "per animal") : isNe ? "जम्मा" : "total";

  const formatQty = (value: number | null | undefined) => {
    if (value == null || Number.isNaN(Number(value))) return "";
    return String(Number(Number(value).toFixed(3)));
  };

  const [selectedFarm, setSelectedFarm] = useState(initialFarmCode || farms[0]?.farm_code || "");
  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const currentHour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()),
  );
  const currentSlot = currentHour < 12 ? "morning" : currentHour < 16 ? "afternoon" : "evening";
  const [sessionDate, setSessionDate] = useState(todayIso);
  const [qtyOverrides, setQtyOverrides] = useState<Record<number, string>>({});
  const [correctingSessionId, setCorrectingSessionId] = useState<number | null>(null);
  const [skipModalSession, setSkipModalSession] = useState<DailySession | null>(null);
  const [skipReason, setSkipReason] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const defaultUnitId = useMemo(() => {
    const kg = units.find((u) => u.unit_symbol.toLowerCase() === "kg");
    return String(kg?.id ?? units[0]?.id ?? "");
  }, [units]);

  // Ad-hoc Additional Feeding modal (multi-product)
  const [adhocOpen, setAdhocOpen] = useState(false);
  const [adhocSelectorOpen, setAdhocSelectorOpen] = useState(false);
  const [adhocSlot, setAdhocSlot] = useState("morning");
  const [adhocScope, setAdhocScope] = useState<"farm" | "animal" | "selected_animals">("farm");
  const [adhocAnimalCode, setAdhocAnimalCode] = useState("");
  const [adhocSelectedCodes, setAdhocSelectedCodes] = useState<string[]>([]);
  const [adhocItems, setAdhocItems] = useState<
    Array<SelectedFeedProduct & { quantity: string; measurement_unit_id: string }>
  >([]);

  // Plan Create/Edit modal (multi-product)
  const [planOpen, setPlanOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [planName, setPlanName] = useState("");
  const [planScope, setPlanScope] = useState<"farm" | "group" | "animal" | "selected_animals">("farm");
  const [planAnimalCode, setPlanAnimalCode] = useState("");
  const [planGroupId, setPlanGroupId] = useState("");
  const [planGroups, setPlanGroups] = useState<Array<{ id: number; group_name: string }>>([]);
  const [planSelectedAnimalCodes, setPlanSelectedAnimalCodes] = useState<string[]>([]);
  const [planSessions, setPlanSessions] = useState<string[]>(["morning", "evening"]);
  const [planCustomLabel, setPlanCustomLabel] = useState("");
  const [planFrequency, setPlanFrequency] = useState<"daily" | "alternate_days" | "custom_days">("daily");
  const [planDaysOfWeek, setPlanDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [planNotes, setPlanNotes] = useState("");
  const [planStartDate, setPlanStartDate] = useState(todayIso);
  const [planEndDate, setPlanEndDate] = useState("");
  const [excludeSession, setExcludeSession] = useState<DailySession | null>(null);
  const [excludeCodes, setExcludeCodes] = useState<string[]>([]);
  const [planOverlapWarning, setPlanOverlapWarning] = useState<string | null>(null);
  const [planSelectorOpen, setPlanSelectorOpen] = useState(false);
  const [planSelectedProducts, setPlanSelectedProducts] = useState<
    Array<
      SelectedFeedProduct & {
        quantity: string;
        measurement_unit_id: string;
        quantity_basis: "total" | "per_animal";
      }
    >
  >([]);

  // Multi-Product Feed Purchase modal
  const [purchaseOpen, setPurchaseOpen] = useState(initialPurchaseOpen);
  const [purSelectorOpen, setPurSelectorOpen] = useState(false);
  const [purSupplier, setPurSupplier] = useState("");
  const [purInvoiceRef, setPurInvoiceRef] = useState("");
  const [purDate, setPurDate] = useState(todayIso);
  const [purLines, setPurLines] = useState<PurchaseFormLine[]>([]);
  const [purNotes, setPurNotes] = useState("");
  const [viewingBatch, setViewingBatch] = useState<PurchaseBatchRow | null>(null);
  const [payingBatch, setPayingBatch] = useState<PurchaseBatchRow | null>(null);

  useEffect(() => {
    if (!selectedFarm) {
      return;
    }
    void financeRequest<Array<{ id: number; group_name: string }>>(
      `/farms/${encodeURIComponent(selectedFarm)}/animal-groups`,
    ).then((res) => {
      setPlanGroups(Array.isArray(res.data) ? res.data : []);
    });
  }, [selectedFarm]);

  const farmAnimals = useMemo(
    () =>
      animals.filter(
        (a) => a.farm_code === selectedFarm && (a.animal_status === "active" || !a.animal_status),
      ),
    [animals, selectedFarm],
  );

  const sessionsQuery = useQuery({
    queryKey: ["feeding-sessions", selectedFarm, sessionDate],
    enabled: sessionMode && Boolean(selectedFarm),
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
        {
          ...(override ? { actual_quantity: Number(override) } : {}),
          ...(excludeCodes.length > 0 ? { excluded_animal_codes: excludeCodes } : {}),
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setCorrectingSessionId(null);
      setFeedback({
        tone: "success",
        text: isNe ? "दाना खुवाइएको पुष्टि भयो।" : "Feeding confirmed.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
      setExcludeSession(null);
      setExcludeCodes([]);
    } finally {
      setBusy(false);
    }
  }

  async function confirmAllPending() {
    const pendingIds = (sessionsQuery.data?.sessions ?? [])
      .filter((s) => s.status === "pending" || s.status === "estimated")
      .map((s) => s.id);
    if (pendingIds.length === 0) return;
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/bulk-confirm`,
        "POST",
        { session_ids: pendingIds, quantities: qtyOverrides },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setFeedback({
        tone: "success",
        text: isNe ? "सबै बाँकी सत्रहरू पुष्टि भए।" : "All pending feeding sessions confirmed.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function submitSkip() {
    if (!skipModalSession) return;
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/${skipModalSession.id}/skip`,
        "POST",
        { reason: skipReason.trim() || (isNe ? "किसानद्वारा छोडियो" : "Skipped by farmer") },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setSkipModalSession(null);
      setSkipReason("");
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
    if (adhocItems.length === 0) {
      setFeedback({ tone: "warning", text: isNe ? "उत्पादन छान्नुहोस्।" : "Select at least one product." });
      return;
    }
    setBusy(true);
    try {
      for (const item of adhocItems) {
        const res = await financeRequest(
          `/farms/${encodeURIComponent(selectedFarm)}/feeding-sessions/adhoc`,
          "POST",
          {
            session_key: crypto.randomUUID(),
            session_date: sessionDate,
            session_slot: adhocSlot,
            scope: adhocScope,
            animal_code:
              adhocScope === "animal"
                ? adhocAnimalCode || farmAnimals[0]?.animal_code
                : undefined,
            selected_animal_codes:
              adhocScope === "selected_animals" ? adhocSelectedCodes : undefined,
            feed_product_id: item.feed_product_id,
            feed_name: item.is_custom ? item.product_name : undefined,
            category_id: item.category_id,
            quantity: Number(item.quantity || 1),
            measurement_unit_id: Number(item.measurement_unit_id || defaultUnitId),
          },
        );
        if (!res.success) {
          setFeedback({ tone: "danger", text: res.message });
          return;
        }
      }
      setAdhocOpen(false);
      setAdhocItems([]);
      setFeedback({
        tone: "success",
        text: isNe ? "अतिरिक्त दाना दर्ता भयो।" : "Additional feeding recorded and confirmed.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  function openNewPlan() {
    setEditingPlanId(null);
    setPlanName("");
    setPlanScope("farm");
    setPlanAnimalCode(farmAnimals[0]?.animal_code ?? "");
    setPlanGroupId("");
    setPlanSelectedAnimalCodes([]);
    setPlanSessions(["morning", "evening"]);
    setPlanCustomLabel("");
    setPlanFrequency("daily");
    setPlanDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
    setPlanNotes("");
    setPlanStartDate(todayIso);
    setPlanEndDate("");
    setPlanSelectedProducts([]);
    setPlanOverlapWarning(null);
    setPlanOpen(true);
  }

  function openEditOrDuplicatePlan(plan: FeedingPlanRow, isDuplicate: boolean) {
    setEditingPlanId(isDuplicate ? null : plan.id);
    setPlanName(isDuplicate ? `${plan.name} (Copy)` : plan.name);
    setPlanScope(
      plan.scope === "animal" || plan.scope === "selected_animals" || plan.scope === "group"
        ? plan.scope
        : "farm",
    );
    setPlanAnimalCode(plan.animal_code ?? farmAnimals[0]?.animal_code ?? "");
    setPlanGroupId(plan.animal_group_id ? String(plan.animal_group_id) : "");
    setPlanSessions(plan.sessions.length > 0 ? plan.sessions : ["morning", "evening"]);
    setPlanCustomLabel(plan.custom_session_label ?? "");
    setPlanFrequency(
      plan.frequency === "alternate_days" || plan.frequency === "custom_days"
        ? plan.frequency
        : "daily",
    );
    setPlanDaysOfWeek(plan.days_of_week?.length ? plan.days_of_week : [0, 1, 2, 3, 4, 5, 6]);
    setPlanNotes(plan.notes ?? "");
    setPlanStartDate(isDuplicate ? todayIso : plan.start_date);
    setPlanEndDate(plan.end_date ?? "");
    setPlanSelectedProducts(
      plan.items.map((it, idx) => ({
        key: it.feed_product_id ? `p:${it.feed_product_id}` : `c:${it.product_name}:${idx}`,
        feed_product_id: it.feed_product_id ?? undefined,
        category_id: it.category_id ?? undefined,
        product_name: it.product_name,
        product_type: "feed",
        is_custom: !it.feed_product_id,
        quantity: String(it.quantity),
        measurement_unit_id: String(it.measurement_unit_id ?? defaultUnitId),
        quantity_basis: it.quantity_basis === "per_animal" ? "per_animal" : "total",
      })),
    );
    setPlanOverlapWarning(null);
    setPlanOpen(true);
  }

  async function savePlan(allowOverlap = false) {
    if (planSelectedProducts.length === 0) {
      setFeedback({
        tone: "warning",
        text: isNe ? "कम्तीमा एउटा उत्पादन छान्नुहोस्।" : "Select at least one product for the plan.",
      });
      return;
    }
    setBusy(true);
    setPlanOverlapWarning(null);
    try {
      const url = editingPlanId
        ? `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans/${editingPlanId}`
        : `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans`;

      const res = await financeRequest(url, editingPlanId ? "PATCH" : "POST", {
        ...(editingPlanId ? {} : { plan_key: crypto.randomUUID() }),
        name: planName,
        scope: planScope,
        animal_code:
          planScope === "animal"
            ? planAnimalCode || farmAnimals[0]?.animal_code
            : undefined,
        selected_animal_codes:
          planScope === "selected_animals" ? planSelectedAnimalCodes : undefined,
        animal_group_id: planScope === "group" ? Number(planGroupId) || undefined : undefined,
        sessions: planSessions,
        custom_session_label: planSessions.includes("custom") ? planCustomLabel.trim() || undefined : undefined,
        frequency: planFrequency,
        days_of_week: planFrequency === "custom_days" ? planDaysOfWeek : undefined,
        notes: planNotes.trim() || undefined,
        start_date: planStartDate,
        end_date: planEndDate || null,
        allow_overlap: allowOverlap,
        items: planSelectedProducts.map((sp) => ({
          feed_product_id: sp.feed_product_id,
          feed_name: sp.is_custom ? sp.product_name : undefined,
          category_id: sp.category_id,
          quantity: Number(sp.quantity || 1),
          measurement_unit_id: Number(sp.measurement_unit_id || defaultUnitId),
          quantity_basis: sp.quantity_basis,
        })),
      });
      if (res.status === 409) {
        setPlanOverlapWarning(res.message);
        return;
      }
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPlanOpen(false);
      setFeedback({
        tone: "success",
        text: isNe ? "दाना तालिका सुरक्षित भयो।" : "Feeding plan saved.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feeding-plans"] });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function togglePlanActive(plan: FeedingPlanRow, active: boolean) {
    setBusy(true);
    try {
      await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feeding-plans/${plan.id}`,
        "PATCH",
        { is_active: active },
      );
      await queryClient.invalidateQueries({ queryKey: ["feeding-plans"] });
    } finally {
      setBusy(false);
    }
  }

  const knownPurchaseRate = (line: PurchaseFormLine): number | null => {
    const unitId = Number(line.measurement_unit_id);
    const product = products.find((p) => p.id === line.feed_product_id);
    const catalog = product?.reference_prices?.NP ?? product?.reference_prices?.IN;
    if (catalog?.amount && Number(catalog.amount) > 0) {
      const amount = Number(catalog.amount);
      if ((catalog.basis || "per_unit") === "per_package" && product?.pack_size) {
        const packUnitId = product.pack_unit?.id;
        if (!packUnitId || packUnitId === unitId) return amount;
        return amount / Number(product.pack_size);
      }
      if (!product?.standard_unit?.id || product.standard_unit.id === unitId) return amount;
    }
    const last = (purchasesQuery.data?.purchases ?? []).find(
      (purchase) =>
        purchase.feed_product_id === line.feed_product_id &&
        purchase.measurement_unit_id === unitId &&
        purchase.unit_price_minor > 0,
    );
    return last ? last.unit_price_minor / 100 : null;
  };

  const purchaseTotals = useMemo(() => {
    let grandTotal = 0;
    let priced = false;
    for (const line of purLines) {
      const rate = knownPurchaseRate(line);
      if (rate == null) continue;
      priced = true;
      grandTotal += (Number(line.quantity) || 0) * rate;
    }
    return { grandTotal, priced };
    // knownPurchaseRate reads products and purchase history for the open form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purLines, products, purchasesQuery.data]);

  async function saveMultiPurchase() {
    if (purLines.length === 0) {
      setFeedback({
        tone: "warning",
        text: isNe ? "खरिदका लागि उत्पादन छान्नुहोस्।" : "Select at least one product to purchase.",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feed-purchases`,
        "POST",
        {
          purchase_key: crypto.randomUUID(),
          supplier_name: purSupplier.trim() || undefined,
          invoice_reference: purInvoiceRef.trim() || undefined,
          purchase_date: purDate,
          notes: purNotes.trim() || undefined,
          items: purLines.map((line) => ({
            feed_product_id: line.feed_product_id,
            product_type: line.product_type,
            product_name: line.is_custom ? line.product_name : undefined,
            category_id: line.category_id,
            quantity: Number(line.quantity),
            measurement_unit_id: Number(line.measurement_unit_id || defaultUnitId),
          })),
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPurchaseOpen(false);
      setPurLines([]);
      setPurSupplier("");
      setPurInvoiceRef("");
      setPurNotes("");
      setFeedback({
        tone: "success",
        text: isNe ? "दाना खरिद सुरक्षित भयो।" : "Feed purchase recorded.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feed-purchases"] });
      await queryClient.invalidateQueries({ queryKey: ["feeding-sessions"] });
    } finally {
      setBusy(false);
    }
  }

  async function submitBatchPayment() {
    if (!payingBatch) return;
    setBusy(true);
    try {
      const res = await financeRequest(
        `/farms/${encodeURIComponent(selectedFarm)}/feed-purchases/batch-payment`,
        "POST",
        {
          purchase_reference: payingBatch.purchase_reference,
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setPayingBatch(null);
      setFeedback({
        tone: "success",
        text: isNe ? "भुक्तानी स्थिति अद्यावधिक भयो।" : "Purchase payment updated.",
      });
      await queryClient.invalidateQueries({ queryKey: ["feed-purchases"] });
    } finally {
      setBusy(false);
    }
  }

  const headerTitle =
    sessionMode
      ? isNe
        ? sessionDate === todayIso
          ? "आजको दाना अभिलेख"
          : "दाना अभिलेख"
        : sessionDate === todayIso
          ? "Today's feeding"
          : "Feeding records"
      : mode === "plans"
        ? isNe
          ? "दाना तालिका"
          : "Feeding Plans"
        : isNe
          ? "दाना खरिद"
          : "Feed Purchases";

  const headerDesc =
    sessionMode
      ? isNe
        ? "आजका बिहान, दिउँसो र बेलुकाका सत्र यहाँ देखिन्छन्। समय सकिएको सत्र स्वतः सम्पन्न हुन्छ। फरक परे मात्र सच्याउनुहोस्।"
        : "Today's morning, afternoon, and evening feeding is shown first. A session is marked complete after its time has passed. Correct it only if something changed."
      : mode === "plans"
        ? isNe
          ? "एक वा धेरै उत्पादनहरू राखेर पुनः प्रयोग गर्न मिल्ने दैनिक दाना तालिका बनाउनुहोस्।"
          : "Create reusable multi-product feeding schedules without counting planned items as consumed until confirmed."
        : isNe
          ? "एकै खरिदमा धेरै दाना, पूरक आहार र घाँस उत्पादनहरू दर्ता गरी मौज्दात र औसत लागत ट्र्याक गर्नुहोस्।"
          : "Record multi-product Feed, Supplement, and Forage purchases under one reference with weighted-average costing.";

  const sessionsBySlot = useMemo(() => {
    const list = sessionsQuery.data?.sessions ?? [];
    const groups: Array<{ slot: string; label: string; items: DailySession[] }> = [
      { slot: "morning", label: isNe ? "बिहानको सत्र" : "Morning Session", items: [] },
      { slot: "afternoon", label: isNe ? "दिउँसोको सत्र" : "Afternoon Session", items: [] },
      { slot: "evening", label: isNe ? "बेलुकाको सत्र" : "Evening Session", items: [] },
      { slot: "custom", label: isNe ? "अन्य सत्र" : "Custom Session", items: [] },
    ];
    for (const s of list) {
      const g = groups.find((x) => x.slot === s.session_slot) ?? groups[3];
      g.items.push(s);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [sessionsQuery.data?.sessions, isNe]);

  if (farms.length === 0) {
    return (
      <Alert tone="info">
        {isNe
          ? "पहिले फार्म दर्ता गर्नुहोस्।"
          : "Register a farm first to manage daily feeding, plans, and purchases."}
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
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

      {/* MODE 1: TODAY'S FEEDING */}
      {sessionMode && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            <div className="flex flex-wrap items-end gap-3">
              {farms.length > 1 && (
                <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-today">
                  <Select
                    id="auto-farm-today"
                    value={selectedFarm}
                    onChange={(e) => setSelectedFarm(e.target.value)}
                  >
                    {farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name} ({f.farm_code})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}
              <FormField label={sessionDate === todayIso ? (isNe ? "आज" : "Today") : isNe ? "मिति" : "Date"} htmlFor="sess-date">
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
              {(sessionsQuery.data?.summary.pending ?? 0) > 0 && mode === "today" && (
                <Button size="sm" onClick={confirmAllPending} loading={busy}>
                  <CheckCheck className="size-4" />
                  {isNe
                    ? `सबै पुष्टि (${sessionsQuery.data?.summary.pending})`
                    : `Confirm All (${sessionsQuery.data?.summary.pending})`}
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={copyYesterday} loading={busy}>
                <Copy className="size-4" />
                {isNe ? "अघिल्लो दिन कपी" : "Copy Previous Day"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setAdhocItems([]);
                  setAdhocOpen(true);
                }}
              >
                <Plus className="size-4" />
                {isNe ? "अतिरिक्त दाना" : "Add Additional Product"}
              </Button>
            </div>
          </Card>

          {sessionsQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "आजको दाना तालिका लोड हुँदैछ..." : "Loading today's feeding sessions..."}
            </Card>
          ) : sessionsQuery.data ? (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label={isNe ? "सम्पन्न" : "Completed"}
                  value={sessionsQuery.data.summary.estimated + sessionsQuery.data.summary.confirmed}
                  tone="green"
                />
                <StatCard label={isNe ? "बाँकी" : "Still due"} value={sessionsQuery.data.summary.pending} tone="amber" />
                <StatCard label={isNe ? "छोडिएको" : "Skipped"} value={sessionsQuery.data.summary.skipped} tone="slate" />
                <StatCard
                  label={isNe ? "उपभोग लागत" : "Consumption cost"}
                  value={formatMoney(sessionsQuery.data.summary.confirmed_cost_minor, sessionsQuery.data.currency, isNe)}
                  tone="green"
                />
              </div>

              {sessionsBySlot.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted">
                  {isNe
                    ? "यस मितिका लागि कुनै तालिकाबद्ध दाना सत्र छैन। 'दाना तालिका' बनाउनुहोस् वा 'अतिरिक्त दाना' थप्नुहोस्।"
                    : "No scheduled feeding sessions for this date. Create a Feeding Plan or click Add Additional Product."}
                </Card>
              ) : (
                <div className="space-y-4">
                  {sessionsBySlot.map((group) => (
                    <Card
                      key={group.slot}
                      className={`space-y-3 p-4 ${
                        sessionDate === todayIso && group.slot === currentSlot ? "ring-2 ring-brand-200" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-line pb-2">
                        <div>
                          <h3 className="text-sm font-bold text-ink">{group.label}</h3>
                          {sessionDate === todayIso && group.slot === currentSlot && (
                            <p className="text-xs text-muted">{isNe ? "अहिलेको सत्र" : "Current session"}</p>
                          )}
                          {group.items.every((i) => i.status === "confirmed" || i.status === "estimated" || i.status === "skipped") && (
                            <p className="text-xs text-muted">
                              {isNe
                                ? "समय सकिएपछि यो सत्र स्वतः सम्पन्न भयो।"
                                : "This session was completed automatically after its feeding time."}
                            </p>
                          )}
                        </div>
                        <Badge
                          tone={
                            group.items.every((i) => i.status === "confirmed" || i.status === "estimated" || i.status === "skipped")
                              ? "success"
                              : "neutral"
                          }
                        >
                          {group.items.every((i) => i.status === "confirmed" || i.status === "estimated" || i.status === "skipped")
                            ? isNe
                              ? "सम्पन्न"
                              : "Completed"
                            : `${group.items.filter((i) => i.status === "confirmed" || i.status === "estimated").length} / ${group.items.length} ${
                                isNe ? "सम्पन्न" : "completed"
                              }`}
                        </Badge>
                      </div>
                      <div className="divide-y divide-line">
                        {group.items.map((s) => {
                          const isEditing = s.status === "pending" || correctingSessionId === s.id;
                          return (
                            <div
                              key={s.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-ink">{s.product_name}</span>
                                  <Badge
                                    tone={
                                      s.status === "confirmed" || s.status === "estimated"
                                        ? "success"
                                        : s.status === "skipped"
                                          ? "neutral"
                                          : "warning"
                                    }
                                  >
                                    {s.status === "estimated"
                                      ? isNe
                                        ? "स्वतः सम्पन्न"
                                        : "Auto-completed"
                                      : s.status === "confirmed"
                                        ? isNe
                                          ? "सम्पन्न"
                                          : "Completed"
                                        : s.status === "skipped"
                                          ? isNe
                                            ? "छोडिएको"
                                            : "Skipped"
                                          : isNe
                                            ? "बाँकी"
                                            : "Pending"}
                                  </Badge>
                                </div>
                                <p className="mt-0.5 text-xs text-muted">
                                  {s.plan_name ? `${s.plan_name} · ` : ""}
                                  {s.animal_name ||
                                    s.animal_code ||
                                    s.animal_group_name ||
                                    (isNe ? "सम्पूर्ण फार्म" : "Entire Farm")}
                                  {s.animals_covered > 0
                                    ? ` (${s.animals_covered} ${isNe ? "पशु" : "animals"})`
                                    : ""}
                                  {` · ${isNe ? "योजना" : "Planned"} ${formatQty(s.planned_quantity)} ${s.unit_symbol ?? ""}`}
                                  {s.actual_quantity != null
                                    ? ` · ${isNe ? "वास्तविक" : "Actual"} ${formatQty(s.actual_quantity)} ${s.unit_symbol ?? ""}`
                                    : ""}
                                  {s.total_cost_minor !== null
                                    ? ` · ${formatMoney(s.total_cost_minor, s.currency, isNe)}`
                                    : ""}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {isEditing ? (
                                  <>
                                    <div className="w-24">
                                      <Input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={
                                          qtyOverrides[s.id] ??
                                          formatQty(s.actual_quantity ?? s.planned_quantity)
                                        }
                                        onChange={(e) =>
                                          setQtyOverrides((prev) => ({
                                            ...prev,
                                            [s.id]: e.target.value,
                                          }))
                                        }
                                      />
                                    </div>
                                    <span className="text-xs font-medium text-muted">
                                      {s.unit_symbol}
                                    </span>
                                    {s.scope !== "animal" && farmAnimals.length > 1 && (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                          setExcludeSession(s);
                                          setExcludeCodes([]);
                                        }}
                                      >
                                        {isNe ? "पशु हटाउनुहोस्" : "Exclude animals"}
                                      </Button>
                                    )}
                                    <Button size="sm" onClick={() => confirmOne(s)} loading={busy}>
                                      <Check className="size-4" />
                                      {correctingSessionId === s.id
                                        ? isNe
                                          ? "सुरक्षित गर्नुहोस्"
                                          : "Save change"
                                        : isNe
                                          ? "पुष्टि गर्नुहोस्"
                                          : "Confirm"}
                                    </Button>
                                    {correctingSessionId === s.id ? (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setCorrectingSessionId(null)}
                                      >
                                        {isNe ? "रद्द" : "Cancel"}
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                          setSkipModalSession(s);
                                          setSkipReason("");
                                        }}
                                        loading={busy}
                                      >
                                        <SkipForward className="size-4" />
                                        {isNe ? "छोड्नुहोस्" : "Skip"}
                                      </Button>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <span className="text-sm font-semibold text-ink">
                                      {formatQty(s.actual_quantity ?? s.planned_quantity)} {s.unit_symbol}
                                    </span>
                                    {(s.status === "confirmed" || s.status === "estimated") && (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                          setQtyOverrides((prev) => ({
                                            ...prev,
                                            [s.id]: formatQty(s.actual_quantity ?? s.planned_quantity),
                                          }));
                                          setCorrectingSessionId(s.id);
                                        }}
                                      >
                                        <Pencil className="size-3.5" />
                                        {isNe ? "सच्याउनुहोस्" : "Correct"}
                                      </Button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* MODE 2: FEEDING PLANS */}
      {mode === "plans" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            {farms.length > 1 ? (
              <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-plans">
                <Select
                  id="auto-farm-plans"
                  value={selectedFarm}
                  onChange={(e) => setSelectedFarm(e.target.value)}
                >
                  {farms.map((f) => (
                    <option key={f.farm_code} value={f.farm_code}>
                      {f.farm_name} ({f.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <div />
            )}
            <Button size="sm" onClick={openNewPlan}>
              <Plus className="size-4" />
              {isNe ? "नयाँ दाना तालिका" : "Create Feeding Plan"}
            </Button>
          </Card>

          {plansQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "तालिकाहरू लोड हुँदैछन्..." : "Loading feeding plans..."}
            </Card>
          ) : (plansQuery.data?.length ?? 0) === 0 ? (
            <Card className="p-8 text-center text-sm text-muted">
              {isNe
                ? "कुनै दाना तालिका छैन। दैनिक पुष्टि सहज बनाउन बहु-उत्पादन तालिका बनाउनुहोस्।"
                : "No feeding plans yet. Create a reusable multi-product routine to prepare daily sessions automatically."}
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {plansQuery.data!.map((p) => (
                <Card key={p.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-ink">{p.name}</h3>
                        <Badge
                          tone={
                            p.end_date && p.end_date < todayIso
                              ? "neutral"
                              : p.is_active
                                ? "success"
                                : "neutral"
                          }
                        >
                          {p.end_date && p.end_date < todayIso
                            ? isNe
                              ? "म्याद सकिएको"
                              : "Expired"
                            : p.is_active
                              ? isNe
                                ? "सक्रिय"
                                : "Active"
                              : isNe
                                ? "रोकिएको"
                                : "Paused"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {scopeLabel(p.scope)} · {p.sessions.map(sessionLabel).join(", ")} · {frequencyLabel(p.frequency)} · {p.items.length}{" "}
                        {isNe ? "उत्पादन" : "products"} · {p.eligible_animals_count}{" "}
                        {isNe ? "सक्रिय पशु" : "eligible animals"}
                        {p.excluded_animals_count > 0
                          ? ` (${p.excluded_animals_count} ${isNe ? "हटाइएका" : "excluded"})`
                          : ""}
                      </p>
                    </div>
                    <DropdownMenu
                      iconOnly
                      variant="ghost"
                      size="sm"
                      triggerLabel={isNe ? "तालिका कार्यहरू" : "Plan actions"}
                      triggerIcon={<MoreVertical className="size-4" />}
                      entries={[
                        {
                          label: isNe ? "सम्पादन गर्नुहोस्" : "Edit Plan",
                          icon: <Pencil className="size-4" />,
                          onSelect: () => openEditOrDuplicatePlan(p, false),
                        },
                        {
                          label: isNe ? "कपी बनाउनुहोस्" : "Duplicate Plan",
                          icon: <Copy className="size-4" />,
                          onSelect: () => openEditOrDuplicatePlan(p, true),
                        },
                        {
                          label: p.is_active
                            ? isNe
                              ? "अस्थायी रोक्नुहोस्"
                              : "Pause Plan"
                            : isNe
                              ? "पुनः सुचारु गर्नुहोस्"
                              : "Resume Plan",
                          icon: <Power className="size-4" />,
                          onSelect: () => void togglePlanActive(p, !p.is_active),
                        },
                      ]}
                    />
                  </div>
                  <ul className="space-y-1 text-sm">
                    {p.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex justify-between rounded-lg bg-canvas px-2.5 py-1.5"
                      >
                        <span className="font-medium text-ink">{item.product_name}</span>
                        <span className="font-semibold text-muted">
                          {item.quantity} {item.unit_symbol} ({quantityBasisLabel(item.quantity_basis)})
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted">
                    {isNe ? "लागू मिति" : "Effective"}: {formatBusinessDate(p.start_date, locale)} →{" "}
                    {p.end_date
                      ? formatBusinessDate(p.end_date, locale)
                      : isNe
                        ? "निरन्तर"
                        : "Ongoing"}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 3: MULTI-PRODUCT FEED PURCHASES */}
      {mode === "purchases" && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-end justify-between gap-3 p-4">
            {farms.length > 1 ? (
              <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="auto-farm-pur">
                <Select
                  id="auto-farm-pur"
                  value={selectedFarm}
                  onChange={(e) => setSelectedFarm(e.target.value)}
                >
                  {farms.map((f) => (
                    <option key={f.farm_code} value={f.farm_code}>
                      {f.farm_name} ({f.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <div />
            )}
            <Button
              size="sm"
              onClick={() => {
                setPurLines([]);
                setPurchaseOpen(true);
              }}
            >
              <Package className="size-4" />
              {isNe ? "दाना खरिद थप्नुहोस्" : "Add Feed Purchase"}
            </Button>
          </Card>

          {purchasesQuery.isLoading ? (
            <Card className="p-6 text-center text-sm text-muted">
              {isNe ? "खरिद विवरण लोड हुँदैछ..." : "Loading feed purchases and stock..."}
            </Card>
          ) : purchasesQuery.data ? (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label={isNe ? "कुल खरिद मूल्य" : "Purchase Value"}
                  value={formatMoney(purchasesQuery.data.period_purchase_value_minor, purchasesQuery.data.currency, isNe)}
                  tone="slate"
                />
                <StatCard
                  label={isNe ? "तिरेको रकम" : "Paid Amount"}
                  value={formatMoney(purchasesQuery.data.period_paid_minor, purchasesQuery.data.currency, isNe)}
                  tone="green"
                />
                <StatCard
                  label={isNe ? "तिर्न बाँकी" : "Outstanding"}
                  value={formatMoney(purchasesQuery.data.total_outstanding_payable_minor, purchasesQuery.data.currency, isNe)}
                  tone="red"
                />
                <StatCard
                  label={isNe ? "बाँकी मौज्दात मूल्य" : "Remaining Stock"}
                  value={formatMoney(purchasesQuery.data.remaining_stock_value_minor, purchasesQuery.data.currency, isNe)}
                  tone="green"
                />
              </div>

              {purchasesQuery.data.stock.length > 0 && (
                <Card className="overflow-x-auto p-4">
                  <h3 className="mb-2 text-sm font-bold text-ink">
                    {isNe ? "बाँकी मौज्दात र भारित औसत लागत" : "Available Stock & Weighted-Average Cost"}
                  </h3>
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "उत्पादन" : "Product"}</th>
                        <th className="py-2 pr-3">{isNe ? "खरिद" : "Purchased"}</th>
                        <th className="py-2 pr-3">{isNe ? "उपभोग" : "Consumed"}</th>
                        <th className="py-2 pr-3">{isNe ? "बाँकी" : "Remaining"}</th>
                        <th className="py-2 text-right">{isNe ? "औसत एकाइ लागत" : "Recorded Unit Cost"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {purchasesQuery.data.stock.map((st, idx) => (
                        <tr key={`${st.product_name}-${idx}`}>
                          <td className="py-2 pr-3 font-medium text-ink">{st.product_name}</td>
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
                <h3 className="mb-3 text-sm font-bold text-ink">
                  {isNe ? "खरिद अभिलेख सूची" : "Purchase Listing"}
                </h3>
                {(purchasesQuery.data.purchase_batches?.length ?? 0) === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">
                    {isNe ? "अहिलेसम्म कुनै दाना खरिद दर्ता भएको छैन।" : "No feed purchases recorded yet."}
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-line text-xs text-muted">
                      <tr>
                        <th className="py-2 pr-3">{isNe ? "सन्दर्भ" : "Reference"}</th>
                        <th className="py-2 pr-3">{isNe ? "मिति" : "Date"}</th>
                        <th className="py-2 pr-3">{isNe ? "आपूर्तिकर्ता" : "Supplier"}</th>
                        <th className="py-2 pr-3">{isNe ? "उत्पादन संख्या" : "Products"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "जम्मा" : "Total"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "तिरेको" : "Paid"}</th>
                        <th className="py-2 pr-3 text-right">{isNe ? "बाँकी" : "Outstanding"}</th>
                        <th className="py-2 pr-3">{isNe ? "स्थिति" : "Status"}</th>
                        <th className="py-2 text-right">{isNe ? "कार्य" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {(purchasesQuery.data.purchase_batches ?? []).map((b) => (
                        <tr key={b.purchase_reference}>
                          <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-ink">
                            {b.purchase_reference}
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            {formatBusinessDate(b.purchase_date, locale)}
                          </td>
                          <td className="py-2.5 pr-3">{b.supplier_name || "—"}</td>
                          <td className="py-2.5 pr-3">
                            <span className="font-medium text-ink">
                              {b.items[0]?.product_name}
                            </span>
                            {b.items_count > 1 && (
                              <Badge tone="brand" className="ml-1.5">
                                +{b.items_count - 1} {isNe ? "थप" : "more"}
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-semibold">
                            {formatMoney(b.total_amount_minor, b.currency, isNe)}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-emerald-700">
                            {formatMoney(b.paid_amount_minor, b.currency, isNe)}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-danger-700">
                            {formatMoney(b.outstanding_minor, b.currency, isNe)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge tone={paymentTone(b.payment_status)}>
                              {paymentLabel(b.payment_status, isNe)}
                            </Badge>
                          </td>
                          <td className="py-2.5 text-right">
                            <DropdownMenu
                              iconOnly
                              variant="ghost"
                              size="sm"
                              triggerLabel={isNe ? "खरिद कार्यहरू" : "Purchase actions"}
                              triggerIcon={<MoreVertical className="size-4" />}
                              entries={[
                                {
                                  label: isNe ? "विवरण हेर्नुहोस्" : "View Details",
                                  icon: <Eye className="size-4" />,
                                  onSelect: () => setViewingBatch(b),
                                },
                                ...(b.outstanding_minor > 0
                                  ? [
                                      {
                                        label: isNe ? "भुक्तानी गर्नुहोस्" : "Pay",
                                        icon: <Check className="size-4" />,
                                        onSelect: () => setPayingBatch(b),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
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

      {/* Skip Session Reason Dialog */}
      <Dialog
        open={Boolean(skipModalSession)}
        onClose={() => setSkipModalSession(null)}
        title={isNe ? "दाना सत्र छोड्नुहोस्" : "Skip Feeding Session"}
      >
        <div className="space-y-3">
          <FormField label={isNe ? "कारण (ऐच्छिक)" : "Reason (Optional)"} htmlFor="sk-reason">
            <Input
              id="sk-reason"
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              placeholder={isNe ? "जस्तै: चरनमा पठाइएको" : "e.g. Animals grazed outdoors"}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSkipModalSession(null)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={submitSkip} loading={busy}>
              {isNe ? "छोड्नुहोस्" : "Confirm Skip"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(excludeSession)}
        onClose={() => {
          setExcludeSession(null);
          setExcludeCodes([]);
        }}
        title={isNe ? "यस सत्रबाट पशु हटाउनुहोस्" : "Exclude animals from this session"}
      >
        <div className="space-y-3">
          <p className="text-sm text-muted">
            {isNe
              ? "हटाइएका पशुहरू यो दाना पुष्टिमा समावेश हुँदैनन्।"
              : "Excluded animals will not be counted in this confirmed feeding."}
          </p>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
            {farmAnimals.map((animal) => (
              <label key={animal.animal_code} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={excludeCodes.includes(animal.animal_code)}
                  onChange={(e) =>
                    setExcludeCodes((prev) =>
                      e.target.checked
                        ? [...prev, animal.animal_code]
                        : prev.filter((code) => code !== animal.animal_code),
                    )
                  }
                />
                {animal.animal_name || animal.animal_code}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setExcludeSession(null);
                setExcludeCodes([]);
              }}
            >
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button
              loading={busy}
              onClick={() => {
                if (excludeSession) void confirmOne(excludeSession);
              }}
            >
              {isNe ? "हटाएर पुष्टि" : "Confirm with exclusions"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Multi-Product Additional Feeding Modal */}
      <Dialog
        open={adhocOpen}
        onClose={() => setAdhocOpen(false)}
        size="lg"
        title={isNe ? "अतिरिक्त दाना थप्नुहोस्" : "Add Additional Feeding"}
      >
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
            <FormField label={isNe ? "क्षेत्र" : "Applicable Animals"} htmlFor="ah-scope">
              <Select
                id="ah-scope"
                value={adhocScope}
                onChange={(e) =>
                  setAdhocScope(e.target.value as "farm" | "animal" | "selected_animals")
                }
              >
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="selected_animals">{isNe ? "छानिएका पशुहरू" : "Selected Animals"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
              </Select>
            </FormField>
          </div>
          {adhocScope === "animal" && (
            <FormField label={isNe ? "पशु" : "Animal"} htmlFor="ah-animal">
              <Select
                id="ah-animal"
                value={adhocAnimalCode}
                onChange={(e) => setAdhocAnimalCode(e.target.value)}
              >
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>
                    {a.animal_name || a.animal_code}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          {adhocScope === "selected_animals" && (
            <div className="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
              {farmAnimals.map((a) => (
                <label key={a.animal_code} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={adhocSelectedCodes.includes(a.animal_code)}
                    onChange={(e) =>
                      setAdhocSelectedCodes((prev) =>
                        e.target.checked
                          ? [...prev, a.animal_code]
                          : prev.filter((c) => c !== a.animal_code),
                      )
                    }
                  />
                  <span>{a.animal_name || a.animal_code}</span>
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-ink">
              {isNe ? `उत्पादनहरू (${adhocItems.length})` : `Products (${adhocItems.length})`}
            </span>
            <Button size="sm" variant="outline" onClick={() => setAdhocSelectorOpen(true)}>
              <Plus className="size-3.5" />
              {isNe ? "उत्पादन छान्नुहोस्" : "Select Products"}
            </Button>
          </div>
          {adhocItems.map((it, idx) => (
            <div key={it.key} className="grid items-center gap-2 rounded-lg border border-line bg-canvas p-2.5 sm:grid-cols-4 text-sm">
              <span className="truncate font-semibold">{it.product_name}</span>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Qty"
                value={it.quantity}
                onChange={(e) =>
                  setAdhocItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row)),
                  )
                }
              />
              <Select
                value={it.measurement_unit_id}
                onChange={(e) =>
                  setAdhocItems((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, measurement_unit_id: e.target.value } : row,
                    ),
                  )
                }
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unit_symbol}
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setAdhocItems((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 className="size-4 text-danger-600" />
              </Button>
            </div>
          ))}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAdhocOpen(false)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={saveAdhoc} loading={busy}>
              {isNe ? "दर्ता र पुष्टि" : "Save & Confirm"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Create / Edit Multi-Product Feeding Plan Modal */}
      <Dialog
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        size="lg"
        title={
          editingPlanId
            ? isNe
              ? "दाना तालिका सम्पादन"
              : "Edit Feeding Plan"
            : isNe
              ? "नयाँ दाना तालिका"
              : "Create Feeding Plan"
        }
      >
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
            <Input
              id="pl-name"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder={isNe ? "जस्तै: दुधालु गाई बिहान-बेलुका दाना" : "e.g. Lactating Herd Daily Ration"}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "लागू हुने पशु" : "Applicable Animals"} htmlFor="pl-scope">
              <Select
                id="pl-scope"
                value={planScope}
                onChange={(e) =>
                  setPlanScope(e.target.value as "farm" | "group" | "animal" | "selected_animals")
                }
              >
                <option value="farm">{isNe ? "सम्पूर्ण फार्म" : "Entire Farm"}</option>
                <option value="group">{isNe ? "पशु समूह" : "Animal Group"}</option>
                <option value="selected_animals">{isNe ? "छानिएका पशुहरू" : "Selected Animals"}</option>
                <option value="animal">{isNe ? "एकल पशु" : "Individual Animal"}</option>
              </Select>
            </FormField>
            <FormField label={isNe ? "आवृत्ति" : "Frequency"} htmlFor="pl-freq">
              <Select
                id="pl-freq"
                value={planFrequency}
                onChange={(e) =>
                  setPlanFrequency(e.target.value as "daily" | "alternate_days" | "custom_days")
                }
              >
                <option value="daily">{isNe ? "दैनिक" : "Every Day"}</option>
                <option value="alternate_days">{isNe ? "एक दिन बिराएर" : "Alternate Days"}</option>
                <option value="custom_days">{isNe ? "छानिएका वार" : "Selected weekdays"}</option>
              </Select>
            </FormField>
          </div>
          {planScope === "group" && (
            <FormField label={isNe ? "पशु समूह" : "Animal Group"} htmlFor="pl-group">
              <Select
                id="pl-group"
                value={planGroupId}
                onChange={(e) => setPlanGroupId(e.target.value)}
              >
                <option value="">{isNe ? "समूह छान्नुहोस्" : "Select group"}</option>
                {planGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.group_name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          {planScope === "animal" && (
            <FormField label={isNe ? "पशु" : "Animal"} htmlFor="pl-animal">
              <Select
                id="pl-animal"
                value={planAnimalCode}
                onChange={(e) => setPlanAnimalCode(e.target.value)}
              >
                {farmAnimals.map((a) => (
                  <option key={a.animal_code} value={a.animal_code}>
                    {a.animal_name || a.animal_code}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          {planScope === "selected_animals" && (
            <div className="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
              {farmAnimals.map((a) => (
                <label key={a.animal_code} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={planSelectedAnimalCodes.includes(a.animal_code)}
                    onChange={(e) =>
                      setPlanSelectedAnimalCodes((prev) =>
                        e.target.checked
                          ? [...prev, a.animal_code]
                          : prev.filter((c) => c !== a.animal_code),
                      )
                    }
                  />
                  <span>{a.animal_name || a.animal_code}</span>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-3 text-sm">
            {(["morning", "afternoon", "evening", "custom"] as const).map((slot) => (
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
                <span>
                  {slot === "morning"
                    ? isNe
                      ? "बिहान"
                      : "Morning"
                    : slot === "afternoon"
                      ? isNe
                        ? "दिउँसो"
                        : "Afternoon"
                      : slot === "evening"
                        ? isNe
                          ? "बेलुका"
                          : "Evening"
                        : isNe
                          ? "अन्य"
                          : "Custom"}
                </span>
              </label>
            ))}
          </div>
          {planSessions.includes("custom") && (
            <FormField label={isNe ? "अनुकूल सत्रको नाम" : "Custom session name"} htmlFor="pl-custom">
              <Input
                id="pl-custom"
                value={planCustomLabel}
                onChange={(e) => setPlanCustomLabel(e.target.value)}
                placeholder={isNe ? "जस्तै: दिउँसो" : "e.g. Midday"}
              />
            </FormField>
          )}
          {planFrequency === "custom_days" && (
            <div className="flex flex-wrap gap-2 text-sm">
              {(
                [
                  [1, isNe ? "सोम" : "Mon"],
                  [2, isNe ? "मंगल" : "Tue"],
                  [3, isNe ? "बुध" : "Wed"],
                  [4, isNe ? "बिही" : "Thu"],
                  [5, isNe ? "शुक्र" : "Fri"],
                  [6, isNe ? "शनि" : "Sat"],
                  [0, isNe ? "आइत" : "Sun"],
                ] as const
              ).map(([day, label]) => (
                <label key={day} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={planDaysOfWeek.includes(day)}
                    onChange={(e) =>
                      setPlanDaysOfWeek((prev) =>
                        e.target.checked ? [...prev, day] : prev.filter((d) => d !== day),
                      )
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-ink">
              {isNe
                ? `छानिएका उत्पादनहरू (${planSelectedProducts.length})`
                : `Feeding Products (${planSelectedProducts.length})`}
            </span>
            <Button size="sm" variant="outline" onClick={() => setPlanSelectorOpen(true)}>
              <Plus className="size-3.5" />
              {isNe ? "उत्पादन छान्नुहोस्" : "Select Products"}
            </Button>
          </div>
          {planSelectedProducts.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">
              {isNe
                ? "'उत्पादन छान्नुहोस्' मा थिचेर दाना, पूरक आहार वा घाँस थप्नुहोस्।"
                : "Click Select Products to choose Feed, Supplements, or Forage."}
            </p>
          ) : (
            <div className="space-y-2 rounded-lg border border-line bg-canvas p-2.5">
              {planSelectedProducts.map((sp, idx) => (
                <div key={sp.key} className="grid items-center gap-2 sm:grid-cols-12 text-sm">
                  <span className="truncate font-semibold text-ink sm:col-span-4">
                    {sp.product_name}
                  </span>
                  <div className="sm:col-span-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="Qty"
                      value={sp.quantity}
                      onChange={(e) =>
                        setPlanSelectedProducts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, quantity: e.target.value } : item,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      value={sp.measurement_unit_id}
                      onChange={(e) =>
                        setPlanSelectedProducts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, measurement_unit_id: e.target.value } : item,
                          ),
                        )
                      }
                    >
                      {compatibleUnitsForProduct(
                        products.find((p) => p.id === sp.feed_product_id),
                        units,
                      ).map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.unit_symbol}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Select
                      value={sp.quantity_basis}
                      onChange={(e) =>
                        setPlanSelectedProducts((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  quantity_basis: e.target.value as "total" | "per_animal",
                                }
                              : item,
                          ),
                        )
                      }
                    >
                      <option value="total">{isNe ? "जम्मा" : "Total"}</option>
                      <option value="per_animal">{isNe ? "प्रति पशु" : "Per Animal"}</option>
                    </Select>
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setPlanSelectedProducts((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="size-4 text-danger-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "प्रभावी सुरु मिति" : "Effective Start Date"} htmlFor="pl-start" required>
              <Input
                id="pl-start"
                type="date"
                value={planStartDate}
                onChange={(e) => setPlanStartDate(e.target.value)}
              />
            </FormField>
            <FormField label={isNe ? "अन्त्य मिति (ऐच्छिक)" : "End Date (Optional)"} htmlFor="pl-end">
              <Input
                id="pl-end"
                type="date"
                value={planEndDate}
                onChange={(e) => setPlanEndDate(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label={isNe ? "निर्देशन (ऐच्छिक)" : "Instructions (Optional)"} htmlFor="pl-notes">
            <Input
              id="pl-notes"
              value={planNotes}
              onChange={(e) => setPlanNotes(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPlanOpen(false)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={() => savePlan(false)} loading={busy}>
              {isNe ? "तालिका सुरक्षित" : "Save Plan"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Multi-Product Feed Purchase Modal */}
      <Dialog
        open={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        size="lg"
        title={isNe ? "दाना खरिद दर्ता (बहु-उत्पादन)" : "Add Feed Purchase"}
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label={isNe ? "खरिद मिति" : "Purchase Date"} htmlFor="pu-date" required>
              <Input
                id="pu-date"
                type="date"
                max={todayIso}
                value={purDate}
                onChange={(e) => setPurDate(e.target.value)}
              />
            </FormField>
            <FormField label={isNe ? "आपूर्तिकर्ता" : "Supplier Name"} htmlFor="pu-sup">
              <Input
                id="pu-sup"
                value={purSupplier}
                onChange={(e) => setPurSupplier(e.target.value)}
                placeholder={isNe ? "पसल वा डिलरको नाम" : "Supplier or dealer"}
              />
            </FormField>
            <FormField label={isNe ? "बिल / सन्दर्भ नं." : "Invoice / Reference (Optional)"} htmlFor="pu-inv">
              <Input
                id="pu-inv"
                value={purInvoiceRef}
                onChange={(e) => setPurInvoiceRef(e.target.value)}
              />
            </FormField>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink">
                {isNe
                  ? `खरिद उत्पादनहरू (${purLines.length})`
                  : `Purchase Products (${purLines.length})`}
              </span>
              <Button size="sm" variant="outline" onClick={() => setPurSelectorOpen(true)}>
                <Plus className="size-3.5" />
                {isNe ? "उत्पादनहरू छान्नुहोस्" : "Select Products"}
              </Button>
            </div>
            {purLines.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-muted">
                {isNe
                  ? "एकै खरिदमा धेरै दाना, पूरक आहार र घाँस छान्न 'उत्पादनहरू छान्नुहोस्' थिच्नुहोस्।"
                  : "Click Select Products to add one or more Feed, Supplement, and Forage items to this purchase."}
              </p>
            ) : (
              <div className="space-y-2">
                {purLines.map((line, idx) => {
                  const rate = knownPurchaseRate(line);
                  const sub = rate == null ? null : Math.max(0, (Number(line.quantity) || 0) * rate);
                  return (
                    <div
                      key={line.key}
                      className="grid items-end gap-2 rounded-xl border border-line bg-canvas p-3 sm:grid-cols-12 text-sm"
                    >
                      <div className="sm:col-span-4">
                        <p className="truncate font-semibold text-ink">{line.product_name}</p>
                        <Badge tone="neutral">{line.product_type}</Badge>
                        {rate != null && (
                          <p className="mt-1 text-xs text-muted">
                            {isNe ? "दर" : "Rate"}: {rate.toFixed(2)}
                          </p>
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <FormField label={isNe ? "परिमाण" : "Qty"} htmlFor={`pq-${line.key}`} required>
                          {(() => {
                            const product = products.find((p) => p.id === line.feed_product_id);
                            if (!product?.pack_size) return null;
                            return (
                              <Input
                                className="mb-1"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder={isNe ? "प्याकेज संख्या" : "Packages"}
                                onChange={(e) => {
                                  const packs = Number(e.target.value);
                                  if (!Number.isFinite(packs) || packs <= 0) return;
                                  const qty = packs * Number(product.pack_size);
                                  setPurLines((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, quantity: String(qty) } : r,
                                    ),
                                  );
                                }}
                              />
                            );
                          })()}
                          <Input
                            id={`pq-${line.key}`}
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={line.quantity}
                            onChange={(e) =>
                              setPurLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, quantity: e.target.value } : r,
                                ),
                              )
                            }
                          />
                        </FormField>
                      </div>
                      <div className="sm:col-span-3">
                        <FormField label={isNe ? "एकाइ" : "Unit"} htmlFor={`pu-${line.key}`}>
                          <Select
                            id={`pu-${line.key}`}
                            value={line.measurement_unit_id}
                            onChange={(e) =>
                              setPurLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, measurement_unit_id: e.target.value } : r,
                                ),
                              )
                            }
                          >
                            {compatibleUnitsForProduct(
                              products.find((p) => p.id === line.feed_product_id),
                              units,
                            ).map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.unit_symbol}
                              </option>
                            ))}
                          </Select>
                        </FormField>
                      </div>
                      <div className="flex items-center justify-between sm:col-span-2 sm:justify-end">
                        {sub != null && <span className="text-xs font-bold">{sub.toFixed(2)}</span>}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setPurLines((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="size-4 text-danger-600" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {purchaseTotals.priced && (
            <div className="rounded-xl border border-line bg-canvas p-3.5 text-sm">
              <div className="flex justify-between font-bold text-ink">
                <span>{isNe ? "जम्मा रकम" : "Total"}</span>
                <span>{purchaseTotals.grandTotal.toFixed(2)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {isNe
                  ? "खरिद सुरक्षित गरेपछि बाँकी रकम भुक्तानी गर्नुहोस्।"
                  : "Save the purchase, then pay the outstanding amount."}
              </p>
            </div>
          )}

          <FormField label={isNe ? "कैफियत (ऐच्छिक)" : "Notes (Optional)"} htmlFor="pu-notes">
            <Input id="pu-notes" value={purNotes} onChange={(e) => setPurNotes(e.target.value)} />
          </FormField>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setPurchaseOpen(false)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={saveMultiPurchase} loading={busy} disabled={purLines.length === 0}>
              {isNe ? "खरिद सुरक्षित गर्नुहोस्" : "Save Purchase"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Purchase Batch Details Modal */}
      <Dialog
        open={Boolean(viewingBatch)}
        onClose={() => setViewingBatch(null)}
        title={viewingBatch ? `${isNe ? "खरिद विवरण" : "Purchase Details"}: ${viewingBatch.purchase_reference}` : ""}
      >
        {viewingBatch && (
          <div className="space-y-3 text-sm">
            <p className="text-xs text-muted">
              {formatBusinessDate(viewingBatch.purchase_date, locale)}
              {viewingBatch.supplier_name ? ` · ${viewingBatch.supplier_name}` : ""}
              {viewingBatch.invoice_reference ? ` · Inv: ${viewingBatch.invoice_reference}` : ""}
            </p>
            <div className="divide-y divide-line rounded-lg border border-line">
              {viewingBatch.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between p-2.5">
                  <div>
                    <p className="font-semibold text-ink">{it.product_name}</p>
                    <p className="text-xs text-muted">
                      {it.quantity} {it.unit_symbol}
                      {it.unit_price_minor > 0
                        ? ` @ ${formatMoney(it.unit_price_minor, it.currency, isNe)}`
                        : ""}
                    </p>
                  </div>
                  <span className="font-bold">
                    {formatMoney(it.total_amount_minor, it.currency, isNe)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-line pt-2 font-bold">
              <span>{isNe ? "जम्मा रकम" : "Total"}</span>
              <span>{formatMoney(viewingBatch.total_amount_minor, viewingBatch.currency, isNe)}</span>
            </div>
          </div>
        )}
      </Dialog>

      {/* Batch Payment Update Modal */}
      <Dialog
        open={Boolean(payingBatch)}
        onClose={() => setPayingBatch(null)}
        title={isNe ? "खरिद भुक्तानी" : "Pay purchase"}
      >
        {payingBatch && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{payingBatch.purchase_reference}</p>
            <p className="text-sm text-ink">
              {isNe ? "तिर्नुपर्ने रकम" : "Amount due"}:{" "}
              <strong>{formatMoney(payingBatch.outstanding_minor, payingBatch.currency, isNe)}</strong>
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setPayingBatch(null)}>
                {isNe ? "रद्द" : "Cancel"}
              </Button>
              <Button onClick={submitBatchPayment} loading={busy}>
                {isNe ? "भुक्तानी गर्नुहोस्" : "Pay"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Reusable Multi-Product Selectors for Adhoc, Plan, and Purchase */}
      <FeedProductSelector
        open={adhocSelectorOpen}
        onClose={() => setAdhocSelectorOpen(false)}
        products={products}
        categories={categories}
        selected={adhocItems}
        onConfirm={(items) =>
          setAdhocItems(
            items.map((item) => {
              const prev = adhocItems.find((p) => p.key === item.key);
              return {
                ...item,
                quantity: prev?.quantity ?? "1",
                measurement_unit_id:
                  prev?.measurement_unit_id ??
                  (item.default_unit_id ? String(item.default_unit_id) : defaultUnitId),
              };
            }),
          )
        }
      />

      <FeedProductSelector
        open={planSelectorOpen}
        onClose={() => setPlanSelectorOpen(false)}
        products={products}
        categories={categories}
        selected={planSelectedProducts}
        onConfirm={(items) =>
          setPlanSelectedProducts(
            items.map((item) => {
              const prev = planSelectedProducts.find((p) => p.key === item.key);
              return {
                ...item,
                quantity: prev?.quantity ?? "1",
                measurement_unit_id:
                  prev?.measurement_unit_id ??
                  (item.default_unit_id ? String(item.default_unit_id) : defaultUnitId),
                quantity_basis: prev?.quantity_basis ?? "total",
              };
            }),
          )
        }
      />

      <FeedProductSelector
        open={purSelectorOpen}
        onClose={() => setPurSelectorOpen(false)}
        products={products}
        categories={categories}
        selected={purLines}
        onConfirm={(items) =>
          setPurLines(
            items.map((item) => {
              const prev = purLines.find((p) => p.key === item.key);
              return {
                ...item,
                quantity: prev?.quantity ?? "1",
                measurement_unit_id:
                  prev?.measurement_unit_id ??
                  (item.default_unit_id ? String(item.default_unit_id) : defaultUnitId),
              };
            }),
          )
        }
      />
    </div>
  );
}
