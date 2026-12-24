"use client";

import { Download, FileText } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";

export interface ReportModuleOption {
  module: string;
  ne: string;
  en: string;
  descNe?: string;
  descEn?: string;
}

export const reportModuleOptions: readonly ReportModuleOption[] = [
  { module: "farm_finance_pnl", ne: "फार्म नाफा-नोक्सान रिपोर्ट", en: "Farm Income, Expense & Profit/Loss", descNe: "आम्दानी, प्रत्यक्ष खर्च, सञ्चालन खर्च र खुद नाफा", descEn: "Income, direct expenses, operating costs, and net profit" },
  { module: "animal_profitability", ne: "पशु-अनुसार नाफा-नोक्सान", en: "Animal Profitability Report", descNe: "प्रत्येक पशुको दूध आम्दानी, दाना खर्च र नाफा", descEn: "Per-animal milk income, feed cost, and net profit" },
  { module: "cash_flow_balances", ne: "नगद प्रवाह र बाँकी हिसाब", en: "Cash Flow & Outstanding Balances", descNe: "नगद प्राप्त/भुक्तानी र लिन/तिर्न बाँकी रकम", descEn: "Cash inflows, outflows, receivables, and payables" },
  { module: "milk_production", ne: "दूध उत्पादन रिपोर्ट", en: "Milk Production", descNe: "बिहान र बेलुकाको दूध उत्पादन विवरण", descEn: "Morning & evening daily milk yields" },
  { module: "milk_sales", ne: "दूध बिक्री रिपोर्ट", en: "Milk Sales", descNe: "डेरी, व्यक्तिगत र सहकारी बिक्री तथा बाँकी रकम", descEn: "Dairy, Personal & Cooperative sales and balances" },
  { module: "feed_consumption", ne: "दाना उपभोग रिपोर्ट", en: "Feed Consumption", descNe: "फार्म र पशुको सम्पूर्ण दाना प्रयोग", descEn: "Complete farm and animal feeding records" },
  { module: "feedax_usage", ne: "FEEDAX उत्पादन प्रयोग", en: "FEEDAX Product Usage", descNe: "FEEDAX ब्रान्डका दानाहरूको प्रयोग विवरण", descEn: "Official FEEDAX feed product usage" },
  { module: "forage_consumption", ne: "घाँस / फोरेज उपभोग", en: "Forage Consumption", descNe: "साइलेज, हेलेज र हरियो/सुक्खा घाँस", descEn: "Silage, haylage, and green/dry fodder usage" },
  { module: "supplement_usage", ne: "सप्लिमेन्ट प्रयोग", en: "Supplement Usage", descNe: "FEEDAX पोषण र भिटामिन सप्लिमेन्ट अभिलेख", descEn: "FEEDAX mineral and nutritional supplements" },
  { module: "health", ne: "पशु स्वास्थ्य रिपोर्ट", en: "Animal Health", descNe: "लक्षण, उपचार र स्वास्थ्य जाँच विवरण", descEn: "Illness, treatments, and clinical checkups" },
  { module: "vaccinations", ne: "खोप अभिलेख", en: "Vaccination Records", descNe: "लगाइएका खोप र आगामी खोप मिति", descEn: "Administered vaccines and upcoming due dates" },
  { module: "deworming", ne: "जुकाको औषधि अभिलेख", en: "Deworming Records", descNe: "दिइएको औषधि, मात्रा र अर्को मिति", descEn: "Recorded products, doses, and next due dates" },
  { module: "feed_purchases", ne: "दाना खरिद रिपोर्ट", en: "Feed Purchases", descNe: "खरिद, भुक्तानी र बाँकी रकम", descEn: "Purchases, payments, and outstanding balances" },
  { module: "reproduction", ne: "प्रजनन अभिलेख", en: "Reproductive Records", descNe: "कृत्रिम गर्भाधान, गर्भ जाँच र ब्याउने मिति", descEn: "Insemination, pregnancy status, and calving" },
  { module: "appointments", ne: "पशु चिकित्सक भेटघाट", en: "Veterinary Appointments", descNe: "बुक गरिएका डाक्टर भेटघाटहरूको सूची", descEn: "Scheduled and past veterinarian appointments" },
  { module: "consultations", ne: "डाक्टर परामर्श विवरण", en: "Doctor Consultations", descNe: "सम्पन्न परामर्श नोट र सिफारिस", descEn: "Completed vet consultation notes & prescriptions" },
  { module: "animal", ne: "पशु अभिलेख सूची", en: "Animal Directory", descNe: "फार्ममा दर्ता भएका सबै पशुहरूको विवरण", descEn: "Registered livestock inventory and breeds" },
  { module: "farm", ne: "फार्म विवरण", en: "Farm Information", descNe: "फार्म, पशु संख्या र गोठको वातावरण", descEn: "Farm profile, herd count, and shed environment" },
  { module: "farmer_profile", ne: "किसान प्रोफाइल", en: "Farmer Profile", descNe: "किसान दर्ता, सम्पर्क र ठेगाना विवरण", descEn: "Farmer identity, contact, and address details" },
  { module: "subscriptions", ne: "सदस्यता इतिहास", en: "Subscription History", descNe: "वार्षिक योजना र मान्य मितिहरू", descEn: "Annual subscription plans and validity periods" },
  { module: "payments", ne: "भुक्तानी इतिहास", en: "Payment History", descNe: "सदस्यता भुक्तानी र रसिद सन्दर्भ", descEn: "Subscription payments and transaction references" },
  { module: "field_activities", ne: "फिल्ड भ्रमण गतिविधि", en: "Field Activities", descNe: "प्राविधिक र कर्मचारीको फार्म भ्रमण", descEn: "Field officer and technician farm visits" },
];

function computeDefaultRange(): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const start = new Date(now.getTime() - 29 * 86_400_000);
  const from = start.toISOString().slice(0, 10);
  return { from, to };
}

export function ReportsPanel({
  farms,
  modules = reportModuleOptions,
}: {
  farms: Array<{ farm_code: string; farm_name: string }>;
  modules?: readonly ReportModuleOption[];
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const toast = useToast();

  const [defaults] = useState(computeDefaultRange);
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [farmCode, setFarmCode] = useState(farms.length === 1 ? farms[0].farm_code : "");
  const [reportLanguage, setReportLanguage] = useState<"ne" | "en">(isNe ? "ne" : "en");
  const [downloadingModule, setDownloadingModule] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload(item: ReportModuleOption) {
    setError(null);
    setDownloadingModule(item.module);
    try {
      const query = new URLSearchParams();
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      if (farmCode) query.set("farm_code", farmCode);
      query.set("language", reportLanguage);

      const response = await fetch(`/api/pdf/${encodeURIComponent(item.module)}?${query.toString()}`, {
        method: "GET",
        credentials: "same-origin",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string };
        const msg =
          body.message ||
          (isNe ? "रिपोर्ट तयार गर्न सकिएन।" : "Could not generate the PDF report.");
        setError(msg);
        toast.error(msg);
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${item.module}-${to || "report"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5_000);
      toast.success(
        isNe ? `${item.ne} डाउनलोड भयो।` : `${item.en} PDF downloaded.`,
      );
    } catch {
      const msg = isNe
        ? "नेटवर्क समस्याका कारण रिपोर्ट डाउनलोड हुन सकेन।"
        : "Network error while downloading the PDF report.";
      setError(msg);
      toast.error(msg);
    } finally {
      setDownloadingModule(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNe ? "PDF रिपोर्टहरू" : "PDF Reports"}
        description={
          isNe
            ? "अवधि र भाषा छानी एकै क्लिकमा आधिकारिक FEEDAX PDF रिपोर्ट डाउनलोड गर्नुहोस्।"
            : "Select your date range and language once, then download any official FEEDAX PDF report in one tap."
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}

      {/* Single Shared Filter Bar — avoids repeating 68 duplicate inputs across 17 cards */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">
            {isNe ? "रिपोर्ट अवधि र भाषा छनोट" : "Report Filters"}
          </h2>
          {farms.length === 1 && <Badge tone="neutral">{farms[0].farm_name}</Badge>}
        </div>

        <div
          className={`grid gap-3 sm:grid-cols-2 ${
            farms.length > 1 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          <FormField label={isNe ? "सुरु मिति (देखि)" : "From Date"} htmlFor="rp-from">
            <Input
              id="rp-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
            />
          </FormField>

          <FormField label={isNe ? "अन्त्य मिति (सम्म)" : "To Date"} htmlFor="rp-to">
            <Input
              id="rp-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
            />
          </FormField>

          {farms.length > 1 && (
            <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="rp-farm">
              <Select
                id="rp-farm"
                value={farmCode}
                onChange={(e) => setFarmCode(e.target.value)}
              >
                <option value="">{isNe ? "सबै फार्महरू" : "All farms"}</option>
                {farms.map((farm) => (
                  <option key={farm.farm_code} value={farm.farm_code}>
                    {farm.farm_name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          <FormField label={isNe ? "रिपोर्टको भाषा" : "PDF Language"} htmlFor="rp-lang">
            <Select
              id="rp-lang"
              value={reportLanguage}
              onChange={(e) => setReportLanguage(e.target.value === "en" ? "en" : "ne")}
            >
              <option value="ne">नेपाली (Nepali)</option>
              <option value="en">English (अंग्रेजी)</option>
            </Select>
          </FormField>
        </div>
      </Card>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((item) => {
          const isBusy = downloadingModule === item.module;
          const desc = isNe ? item.descNe : item.descEn;
          return (
            <Card
              key={item.module}
              className="flex flex-col justify-between gap-4 p-4 transition-colors hover:border-brand-400"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ink">
                    {isNe ? item.ne : item.en}
                  </h3>
                  {desc && <p className="mt-0.5 text-xs text-muted">{desc}</p>}
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={isBusy}
                disabled={downloadingModule !== null && !isBusy}
                onClick={() => void handleDownload(item)}
                className="w-full justify-center"
                aria-label={
                  isBusy
                    ? isNe
                      ? `${item.ne} तयार हुँदैछ`
                      : `Generating ${item.en} PDF`
                    : isNe
                      ? `${item.ne} PDF डाउनलोड गर्नुहोस्`
                      : `Download ${item.en} PDF`
                }
              >
                <Download className="size-3.5" aria-hidden="true" />
                {isBusy
                  ? isNe
                    ? "तयार हुँदैछ..."
                    : "Generating PDF..."
                  : isNe
                    ? "PDF डाउनलोड गर्नुहोस्"
                    : "Download PDF"}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
