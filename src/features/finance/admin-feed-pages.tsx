"use client";

import { useQuery } from "@tanstack/react-query";
import { MoreVertical, Pencil, Plus, Power } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import type { AdminMeasurementUnit } from "@/features/admin/feed/types";
import { useTranslation } from "@/hooks/use-translation";
import { readAdminCountryCookie } from "@/lib/admin-country-client";
import { formatBusinessDate } from "@/lib/i18n/format";

import { financeRequest } from "./finance-api";
import { formatMoney, paymentLabel, paymentTone } from "./finance-types";

function feedSessionLabel(slot: string, isNe: boolean) {
  if (slot === "morning") return isNe ? "बिहान" : "Morning";
  if (slot === "afternoon") return isNe ? "दिउँसो" : "Afternoon";
  if (slot === "evening") return isNe ? "बेलुका" : "Evening";
  if (slot === "custom") return isNe ? "अन्य" : "Custom";
  return slot;
}

function feedFrequencyLabel(freq: string, isNe: boolean) {
  if (freq === "daily") return isNe ? "दैनिक" : "Daily";
  if (freq === "alternate_days") return isNe ? "एक दिन बिराएर" : "Alternate days";
  if (freq === "custom_days") return isNe ? "छानिएका वार" : "Selected weekdays";
  return freq;
}

interface AdminFeedOverviewData {
  today: string;
  from: string;
  to: string;
  metrics: {
    animals_fed_today: number;
    farms_confirmed_today: number;
    active_feeding_plans: number;
    pending_sessions_today: number;
    confirmed_sessions_today: number;
  };
  consumption_by_type: Record<string, number>;
  costs_by_currency: Array<{
    currency: string;
    confirmed_consumption_cost_minor: number;
    purchase_value_minor: number;
  }>;
  top_products: Array<{ product_name: string; confirmed_sessions: number }>;
}

interface AdminFeedPlanRow {
  id: number;
  name: string;
  farm_code: string | null;
  farm_name: string | null;
  farmer_name: string | null;
  scope: string;
  sessions: string[];
  frequency: string;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  items_count: number;
}

interface AdminFeedPurchaseRow {
  id: number;
  farm_code: string | null;
  farm_name: string | null;
  farmer_name: string | null;
  product_name: string;
  supplier_name: string | null;
  purchase_date: string;
  quantity: number;
  unit_symbol: string | null;
  total_amount_minor: number;
  paid_amount_minor: number;
  outstanding_minor: number;
  payment_status: string;
  currency: string;
}

export function AdminFeedOverviewView() {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const todayIso = new Date().toISOString().slice(0, 10);
  const [country, setCountry] = useState("");
  const [from, setFrom] = useState(
    new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(todayIso);

  useEffect(() => {
    const selected = readAdminCountryCookie();
    setCountry(selected === "ALL" ? "" : selected);
  }, []);

  const query = useQuery({
    queryKey: ["admin-feed-overview", country, from, to],
    queryFn: async () => {
      const params = new URLSearchParams({ from, to });
      if (country) params.set("country_code", country);
      const res = await financeRequest<AdminFeedOverviewData>(`/admin/feed/overview?${params}`);
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  const d = query.data;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "दाना व्यवस्थापन सारांश" : "Feed Management Overview"}
        description={
          isNe
            ? "पुष्टि भएका दैनिक दाना, सक्रिय तालिका र उपभोग लागतको वास्तविक विवरण।"
            : "Confirmed daily feedings, active plans, consumption costs, and top products."
        }
        actions={
          <Link href="/admin/feed/catalog" className={buttonStyles({ size: "sm" })}>
            {isNe ? "उत्पादन कैटलग" : "Product Catalog"}
          </Link>
        }
      />

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <FormField label={isNe ? "सुरु मिति" : "From"} htmlFor="afo-from">
          <Input id="afo-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </FormField>
        <FormField label={isNe ? "अन्त्य मिति" : "To"} htmlFor="afo-to">
          <Input id="afo-to" type="date" value={to} max={todayIso} onChange={(e) => setTo(e.target.value)} />
        </FormField>
      </Card>

      {query.isError ? (
        <Alert tone="danger" title={isNe ? "सारांश लोड भएन" : "Overview could not load"}>
          {query.error instanceof Error ? query.error.message : isNe ? "पुनः प्रयास गर्नुहोस्।" : "Please try again."}
        </Alert>
      ) : query.isLoading || !d ? (
        <Card className="p-6 text-center text-sm text-muted">{isNe ? "लोड हुँदैछ..." : "Loading..."}</Card>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
            <StatCard label={isNe ? "आज खुवाइएका पशु" : "Animals Fed Today"} value={d.metrics.animals_fed_today} tone="green" />
            <StatCard label={isNe ? "पुष्टि फार्म (आज)" : "Farms Confirmed Today"} value={d.metrics.farms_confirmed_today} tone="green" />
            <StatCard label={isNe ? "सक्रिय तालिका" : "Active Plans"} value={d.metrics.active_feeding_plans} tone="slate" />
            <StatCard label={isNe ? "बाँकी सत्र (आज)" : "Pending Today"} value={d.metrics.pending_sessions_today} tone="amber" />
            <StatCard label={isNe ? "पुष्टि सत्र (आज)" : "Confirmed Today"} value={d.metrics.confirmed_sessions_today} tone="green" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4 space-y-3">
              <h2 className="text-sm font-bold text-ink">
                {isNe ? "उपभोग लागत र खरिद (मुद्रा अनुसार)" : "Consumption Cost vs. Purchases (By Currency)"}
              </h2>
              {d.costs_by_currency.length === 0 ? (
                <p className="text-sm text-muted">{isNe ? "कुनै डेटा छैन।" : "No recorded costs in this period."}</p>
              ) : (
                <div className="space-y-2">
                  {d.costs_by_currency.map((c) => (
                    <div key={c.currency} className="flex items-center justify-between rounded-lg border border-line p-3 text-sm">
                      <span className="font-bold text-ink">{c.currency}</span>
                      <div className="text-right">
                        <p>{isNe ? "उपभोग" : "Consumption"}: <strong>{formatMoney(c.confirmed_consumption_cost_minor, c.currency, isNe)}</strong></p>
                        <p className="text-xs text-muted">{isNe ? "खरिद" : "Purchases"}: {formatMoney(c.purchase_value_minor, c.currency, isNe)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-4 space-y-3">
              <h2 className="text-sm font-bold text-ink">
                {isNe ? "धेरै प्रयोग भएका उत्पादनहरू" : "Frequently Used Products"}
              </h2>
              {d.top_products.length === 0 ? (
                <p className="text-sm text-muted">{isNe ? "कुनै पुष्टि उपभोग छैन।" : "No confirmed feeding sessions yet."}</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {d.top_products.map((tp) => (
                    <li key={tp.product_name} className="flex justify-between py-2">
                      <span className="font-medium text-ink">{tp.product_name}</span>
                      <Badge tone="brand">{tp.confirmed_sessions} {isNe ? "सत्र" : "sessions"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export function AdminFeedPlansView() {
  const { locale } = useTranslation();
  const isNe = locale === "ne";

  const query = useQuery({
    queryKey: ["admin-feed-plans", readAdminCountryCookie()],
    queryFn: async () => {
      const res = await financeRequest<AdminFeedPlanRow[]>("/admin/feed/plans");
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "दाना तालिकाहरू" : "Feeding Plans"}
        description={isNe ? "फार्महरूमा सक्रिय र निष्क्रिय दैनिक दाना तालिकाहरू।" : "Reusable feeding schedules across authorized farms."}
      />
      <Card className="overflow-x-auto p-4">
        {query.isLoading ? (
          <p className="py-6 text-center text-sm text-muted">{isNe ? "लोड हुँदैछ..." : "Loading..."}</p>
        ) : (query.data?.length ?? 0) === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{isNe ? "कुनै दाना तालिका भेटिएन।" : "No feeding plans found."}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="py-2 pr-3">{isNe ? "तालिका" : "Plan Name"}</th>
                <th className="py-2 pr-3">{isNe ? "फार्म / किसान" : "Farm / Farmer"}</th>
                <th className="py-2 pr-3">{isNe ? "सत्र / आवृत्ति" : "Sessions / Frequency"}</th>
                <th className="py-2 pr-3">{isNe ? "उत्पादन" : "Products"}</th>
                <th className="py-2 pr-3">{isNe ? "अवधि" : "Effective"}</th>
                <th className="py-2 text-right">{isNe ? "स्थिति" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {query.data!.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-3 font-semibold text-ink">{p.name}</td>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium">{p.farm_name}</p>
                    <p className="text-xs text-muted">{p.farmer_name} · {p.farm_code}</p>
                  </td>
                  <td className="py-2.5 pr-3">{p.sessions.map((s) => feedSessionLabel(s, isNe)).join(", ")} · {feedFrequencyLabel(p.frequency, isNe)}</td>
                  <td className="py-2.5 pr-3">{p.items_count}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {formatBusinessDate(p.start_date, locale)} → {p.end_date ? formatBusinessDate(p.end_date, locale) : (isNe ? "निरन्तर" : "Ongoing")}
                  </td>
                  <td className="py-2.5 text-right">
                    <Badge tone={p.is_active ? "success" : "neutral"}>
                      {p.is_active ? (isNe ? "सक्रिय" : "Active") : (isNe ? "निष्क्रिय" : "Paused")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export function AdminFeedPurchasesView() {
  const { locale } = useTranslation();
  const isNe = locale === "ne";

  const query = useQuery({
    queryKey: ["admin-feed-purchases", readAdminCountryCookie()],
    queryFn: async () => {
      const res = await financeRequest<AdminFeedPurchaseRow[]>("/admin/feed/purchases");
      if (!res.success || !res.data) throw new Error(res.message);
      return res.data;
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "दाना व्यवस्थापन" : "Feed Management"}
        title={isNe ? "दाना खरिद इतिहास" : "Feed Purchases"}
        description={isNe ? "दाना, सप्लिमेन्ट र घाँस खरिद तथा भुक्तानी स्थिति।" : "Feed, supplement, and forage purchases across farms."}
      />
      <Card className="overflow-x-auto p-4">
        {query.isLoading ? (
          <p className="py-6 text-center text-sm text-muted">{isNe ? "लोड हुँदैछ..." : "Loading..."}</p>
        ) : (query.data?.length ?? 0) === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{isNe ? "कुनै खरिद अभिलेख छैन।" : "No feed purchases recorded yet."}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="py-2 pr-3">{isNe ? "मिति" : "Date"}</th>
                <th className="py-2 pr-3">{isNe ? "फार्म / किसान" : "Farm / Farmer"}</th>
                <th className="py-2 pr-3">{isNe ? "उत्पादन / आपूर्तिकर्ता" : "Product / Supplier"}</th>
                <th className="py-2 pr-3">{isNe ? "परिमाण" : "Qty"}</th>
                <th className="py-2 pr-3">{isNe ? "भुक्तानी" : "Status"}</th>
                <th className="py-2 text-right">{isNe ? "जम्मा रकम" : "Total"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {query.data!.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-3 whitespace-nowrap">{formatBusinessDate(p.purchase_date, locale)}</td>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium">{p.farm_name}</p>
                    <p className="text-xs text-muted">{p.farmer_name}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium">{p.product_name}</p>
                    {p.supplier_name && <p className="text-xs text-muted">{p.supplier_name}</p>}
                  </td>
                  <td className="py-2.5 pr-3">{p.quantity} {p.unit_symbol}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={paymentTone(p.payment_status)}>
                      {paymentLabel(p.payment_status, isNe)}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right font-semibold">
                    {formatMoney(p.total_amount_minor, p.currency, isNe)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export function AdminFeedSettingsView({ units }: { units: AdminMeasurementUnit[] }) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminMeasurementUnit | null>(null);
  const [nameNe, setNameNe] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [symbol, setSymbol] = useState("");
  const [unitType, setUnitType] = useState<"weight" | "volume" | "count" | "package">("weight");
  const [baseUnitId, setBaseUnitId] = useState("");
  const [conversion, setConversion] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const compatibleBaseUnits = units.filter(
    (u) => u.unit_type === unitType && !u.base_unit && (!editing || u.id !== editing.id),
  );

  function openUnitModal(unit?: AdminMeasurementUnit) {
    setEditing(unit ?? null);
    setNameNe(unit?.unit_name_ne ?? "");
    setNameEn(unit?.unit_name_en ?? "");
    setSymbol(unit?.unit_symbol ?? "");
    setUnitType(
      (unit?.unit_type as "weight" | "volume" | "count" | "package") ?? "weight",
    );
    setBaseUnitId(unit?.base_unit ? String(unit.base_unit.id) : "");
    setConversion(unit?.conversion_to_base ? String(unit.conversion_to_base) : "");
    setIsActive(unit?.is_active !== false);
    setModalOpen(true);
  }

  async function saveUnit() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await financeRequest(
        editing ? `/measurement-units/${editing.id}` : "/measurement-units",
        editing ? "PATCH" : "POST",
        {
          unit_name_ne: nameNe.trim(),
          unit_name_en: nameEn.trim() || null,
          unit_symbol: symbol.trim(),
          unit_type: unitType,
          base_unit_id: baseUnitId ? Number(baseUnitId) : null,
          conversion_to_base: baseUnitId && conversion ? Number(conversion) : null,
          is_active: isActive,
        },
      );
      if (!res.success) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setModalOpen(false);
      setFeedback({
        tone: "success",
        text: isNe ? "मापन एकाइ सुरक्षित भयो।" : "Measurement unit saved.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleUnit(unit: AdminMeasurementUnit) {
    setBusy(true);
    try {
      const res = await financeRequest(`/measurement-units/${unit.id}`, "PATCH", {
        is_active: unit.is_active === false,
      });
      if (res.success) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={isNe ? "सेटिङहरू" : "Settings"}
        title={isNe ? "दाना सेटिङ र मापन एकाइहरू" : "Feed Settings & Measurement Units"}
        description={
          isNe
            ? "दाना, पूरक आहार र घाँसका लागि मान्य मापन एकाइ र मिल्दो रूपान्तरण नियमहरू।"
            : "Manage measurement units, dimensions, and compatible unit conversions for Feed Management."
        }
        actions={
          <Button size="sm" onClick={() => openUnitModal()}>
            <Plus className="size-4" />
            {isNe ? "नयाँ एकाइ थप्नुहोस्" : "Add Measurement Unit"}
          </Button>
        }
      />
      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}
      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-xs font-semibold uppercase text-muted">
                <th className="px-4 py-2.5">{isNe ? "नेपाली नाम" : "Nepali Name"}</th>
                <th className="px-3 py-2.5">{isNe ? "अंग्रेजी नाम" : "English Name"}</th>
                <th className="px-3 py-2.5">{isNe ? "चिन्ह" : "Symbol"}</th>
                <th className="px-3 py-2.5">{isNe ? "आयाम" : "Dimension"}</th>
                <th className="px-3 py-2.5">{isNe ? "मिल्दो रूपान्तरण" : "Conversion"}</th>
                <th className="px-3 py-2.5">{isNe ? "स्थिति" : "Status"}</th>
                <th className="px-3 py-2.5 text-right">{isNe ? "कार्य" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {units.map((u) => (
                <tr key={u.id} className="hover:bg-canvas/50">
                  <td className="px-4 py-2.5 font-semibold text-ink">{u.unit_name_ne}</td>
                  <td className="px-3 py-2.5 text-muted">{u.unit_name_en || "—"}</td>
                  <td className="px-3 py-2.5 font-mono text-xs">{u.unit_symbol}</td>
                  <td className="px-3 py-2.5 capitalize">{u.unit_type ?? "—"}</td>
                  <td className="px-3 py-2.5 text-xs text-muted">
                    {u.base_unit && u.conversion_to_base
                      ? `1 ${u.unit_symbol} = ${u.conversion_to_base} ${u.base_unit.unit_symbol}`
                      : isNe
                        ? "आधार एकाइ"
                        : "Base Unit"}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge tone={u.is_active !== false ? "success" : "neutral"}>
                      {u.is_active !== false
                        ? isNe
                          ? "सक्रिय"
                          : "Active"
                        : isNe
                          ? "निष्क्रिय"
                          : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu
                      iconOnly
                      variant="ghost"
                      size="sm"
                      triggerLabel={isNe ? "कार्यहरू" : "Unit actions"}
                      triggerIcon={<MoreVertical className="size-4" />}
                      entries={[
                        {
                          label: isNe ? "सम्पादन गर्नुहोस्" : "Edit Unit",
                          icon: <Pencil className="size-4" />,
                          onSelect: () => openUnitModal(u),
                        },
                        {
                          label:
                            u.is_active !== false
                              ? isNe
                                ? "निष्क्रिय गर्नुहोस्"
                                : "Deactivate"
                              : isNe
                                ? "सक्रिय गर्नुहोस्"
                                : "Activate",
                          icon: <Power className="size-4" />,
                          onSelect: () => void toggleUnit(u),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? isNe
              ? "मापन एकाइ सम्पादन"
              : "Edit Measurement Unit"
            : isNe
              ? "नयाँ मापन एकाइ"
              : "Add Measurement Unit"
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "एकाइ नाम (नेपाली)" : "Unit Name (Nepali)"} htmlFor="mu-ne" required>
              <Input id="mu-ne" value={nameNe} onChange={(e) => setNameNe(e.target.value)} required />
            </FormField>
            <FormField label={isNe ? "एकाइ नाम (अंग्रेजी)" : "Unit Name (English)"} htmlFor="mu-en">
              <Input id="mu-en" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "चिन्ह (Symbol)" : "Unit Symbol"} htmlFor="mu-sym" required>
              <Input id="mu-sym" value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="e.g. kg, g, L, ml" required />
            </FormField>
            <FormField label={isNe ? "मापन आयाम" : "Measurement Dimension"} htmlFor="mu-type" required>
              <Select
                id="mu-type"
                value={unitType}
                onChange={(e) => {
                  setUnitType(e.target.value as "weight" | "volume" | "count" | "package");
                  setBaseUnitId("");
                }}
              >
                <option value="weight">{isNe ? "तौल (Weight)" : "Weight"}</option>
                <option value="volume">{isNe ? "आयतन (Volume)" : "Volume"}</option>
                <option value="count">{isNe ? "गन्ती (Count)" : "Count"}</option>
                <option value="package">{isNe ? "प्याकेज (Package)" : "Package"}</option>
              </Select>
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={isNe ? "मिल्दो आधार एकाइ (ऐच्छिक)" : "Compatible Base Unit (Optional)"} htmlFor="mu-base">
              <Select id="mu-base" value={baseUnitId} onChange={(e) => setBaseUnitId(e.target.value)}>
                <option value="">{isNe ? "-- यो आफैं आधार एकाइ हो --" : "-- This is a base unit --"}</option>
                {compatibleBaseUnits.map((bu) => (
                  <option key={bu.id} value={bu.id}>
                    {bu.unit_symbol} ({isNe ? bu.unit_name_ne : bu.unit_name_en})
                  </option>
                ))}
              </Select>
            </FormField>
            {baseUnitId && (
              <FormField label={isNe ? "रूपान्तरण मान" : "Conversion Factor to Base"} htmlFor="mu-conv" required>
                <Input
                  id="mu-conv"
                  type="number"
                  step="0.000001"
                  min="0.000001"
                  value={conversion}
                  onChange={(e) => setConversion(e.target.value)}
                  placeholder="e.g. 0.001 for g -> kg"
                />
              </FormField>
            )}
          </div>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="mu-active">
            <Select value={isActive ? "1" : "0"} onChange={(e) => setIsActive(e.target.value === "1")}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {isNe ? "रद्द" : "Cancel"}
            </Button>
            <Button onClick={saveUnit} loading={busy}>
              {isNe ? "सुरक्षित गर्नुहोस्" : "Save Unit"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
