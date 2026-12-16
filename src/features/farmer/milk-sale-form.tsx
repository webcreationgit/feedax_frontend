"use client";

import { ArrowLeft, Check, ChevronDown, ChevronUp, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { formatCurrency } from "@/lib/i18n/format";

import { createMilkSaleAction } from "./feedback-actions";

export interface MilkSaleFarmOption {
  farm_code: string;
  farm_name: string;
}

const categories = ["dairy", "personal", "cooperative"] as const;
type PaymentMode = "paid" | "partial" | "pending";

function categoryLabel(cat: string, isNe: boolean): string {
  if (cat === "dairy") return isNe ? "डेरी" : "Dairy";
  if (cat === "personal") return isNe ? "व्यक्तिगत" : "Personal";
  if (cat === "cooperative") return isNe ? "सहकारी" : "Cooperative";
  return cat;
}

export function MilkSaleForm({
  farms,
  backHref,
  currencyCode = "NPR",
}: {
  farms: MilkSaleFarmOption[];
  backHref: string;
  currencyCode?: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const [quantityInput, setQuantityInput] = useState("");
  const [rateInput, setRateInput] = useState("");
  const [deductionsInput, setDeductionsInput] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("paid");
  const [receivedInput, setReceivedInput] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const calculation = useMemo(() => {
    const qty = Math.max(0, Number.parseFloat(quantityInput) || 0);
    const rate = Math.max(0, Number.parseFloat(rateInput) || 0);
    const ded = Math.max(0, Number.parseFloat(deductionsInput) || 0);
    const gross = Math.round(qty * rate * 100) / 100;
    const net = Math.max(0, Math.round((gross - ded) * 100) / 100);
    const received =
      paymentMode === "paid"
        ? net
        : paymentMode === "pending"
          ? 0
          : Math.min(net, Math.max(0, Number.parseFloat(receivedInput) || 0));
    const outstanding = Math.max(0, Math.round((net - received) * 100) / 100);
    return { gross, net, received, outstanding };
  }, [quantityInput, rateInput, deductionsInput, paymentMode, receivedInput]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    fd.set("received_amount", String(calculation.received));
    if (!fd.get("deductions")) fd.set("deductions", "0");

    startTransition(async () => {
      const result = await createMilkSaleAction(null, fd);
      if (result.success) {
        setError(null);
        toast.success(result.message);
        router.push(backHref);
        router.refresh();
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={isNe ? "नयाँ दूध बिक्री" : "Record Milk Sale"}
        description={
          isNe
            ? "दूध उत्पादनबाट अलग राखी डेरी, व्यक्तिगत र सहकारी बिक्री तथा आम्दानी टिप्नुहोस्।"
            : "Record Dairy, Personal, and Cooperative milk sales separately from milk production."
        }
        back={{ href: backHref, label: isNe ? "दूध बिक्रीमा फर्कनुहोस्" : "Back to milk sales" }}
      />

      {error && <Alert tone="danger">{error}</Alert>}

      <Card className="space-y-4">
        {farms.length === 1 && <Badge tone="neutral">{farms[0].farm_name}</Badge>}

        <form onSubmit={submit} className="space-y-4">
          {farms.length === 1 && <input type="hidden" name="farm_code" value={farms[0].farm_code} />}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {farms.length > 1 && (
              <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="ms-farm" required>
                <Select id="ms-farm" name="farm_code" required defaultValue={farms[0]?.farm_code ?? ""}>
                  {farms.map((farm) => (
                    <option key={farm.farm_code} value={farm.farm_code}>
                      {farm.farm_name} ({farm.farm_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            <FormField label={isNe ? "बिक्री मिति" : "Sales date"} htmlFor="ms-date" required>
              <Input id="ms-date" name="sales_date" type="date" defaultValue={today} max={today} required />
            </FormField>

            <FormField label={isNe ? "बिक्री प्रकार" : "Sale category"} htmlFor="ms-cat" required>
              <Select id="ms-cat" name="category" defaultValue="dairy" required>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat, isNe)}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={isNe ? "खरिदकर्ताको नाम (वैकल्पिक)" : "Buyer name (optional)"}
              htmlFor="ms-buyer"
            >
              <Input
                id="ms-buyer"
                name="buyer_name"
                maxLength={150}
                placeholder={isNe ? "जस्तै: दुग्ध सहकारी / राम डेरी" : "e.g. Local Dairy / Co-op"}
              />
            </FormField>

            <FormField label={isNe ? "परिमाण (लिटर)" : "Quantity (litres)"} htmlFor="ms-qty" required>
              <Input
                id="ms-qty"
                name="quantity"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="10.0"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                required
              />
            </FormField>

            <FormField label={isNe ? "प्रति लिटर दर" : "Rate per litre"} htmlFor="ms-rate" required>
              <Input
                id="ms-rate"
                name="rate_per_litre"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="95.00"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                required
              />
            </FormField>

            <FormField label={isNe ? "भुक्तानी स्थिति" : "Payment received"} htmlFor="ms-paymode">
              <Select
                id="ms-paymode"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              >
                <option value="paid">{isNe ? "पूरा भुक्तानी प्राप्त" : "Paid in full"}</option>
                <option value="pending">{isNe ? "उधारो / बाँकी (अहिले ०)" : "Pending / Credit (unpaid)"}</option>
                <option value="partial">{isNe ? "आंशिक रकम प्राप्त" : "Partial payment received"}</option>
              </Select>
            </FormField>

            {paymentMode === "partial" && (
              <FormField label={isNe ? "प्राप्त रकम" : "Received amount"} htmlFor="ms-rec" required>
                <Input
                  id="ms-rec"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  max={calculation.net || undefined}
                  value={receivedInput}
                  onChange={(e) => setReceivedInput(e.target.value)}
                  required
                />
              </FormField>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border border-brand-200 bg-brand-50 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-brand-700">
                {isNe ? "खुद बिक्री रकम (परिमाण × दर)" : "Auto-calculated Net Sales"}
              </p>
              {calculation.outstanding > 0 && (
                <p className="text-xs text-warning-700">
                  {isNe ? "बाँकी रकम:" : "Outstanding balance:"}{" "}
                  <strong>{formatCurrency(calculation.outstanding, locale, currencyCode)}</strong>
                </p>
              )}
            </div>
            <p className="text-xl font-extrabold text-brand-700">
              {formatCurrency(calculation.net, locale, currencyCode)}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
            >
              {showAdvanced ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              {isNe
                ? "थप विवरण (फ्याट %, SNF %, कट्टी र कैफियत)"
                : "Optional quality & deductions (Fat %, SNF %, deductions, notes)"}
            </button>

            {showAdvanced && (
              <div className="mt-3 grid gap-4 border border-line bg-canvas/40 p-3.5 sm:grid-cols-3">
                <FormField label={isNe ? "फ्याट (%)" : "Fat (%)"} htmlFor="ms-fat">
                  <Input id="ms-fat" name="fat_percentage" type="number" inputMode="decimal" step="0.01" min="0" max="100" />
                </FormField>
                <FormField label={isNe ? "SNF (%)" : "SNF (%)"} htmlFor="ms-snf">
                  <Input id="ms-snf" name="snf_percentage" type="number" inputMode="decimal" step="0.01" min="0" max="100" />
                </FormField>
                <FormField label={isNe ? "कट्टी रकम" : "Deductions"} htmlFor="ms-ded">
                  <Input
                    id="ms-ded"
                    name="deductions"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={deductionsInput}
                    onChange={(e) => setDeductionsInput(e.target.value)}
                    placeholder="0"
                  />
                </FormField>
                <div className="sm:col-span-3">
                  <FormField label={isNe ? "कैफियत / नोट" : "Notes"} htmlFor="ms-notes">
                    <Textarea id="ms-notes" name="notes" rows={2} />
                  </FormField>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
            <Link href={backHref} className={buttonStyles({ variant: "secondary", size: "md" })}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {isNe ? "रद्द" : "Cancel"}
            </Link>
            <Button type="submit" loading={pending} className="w-full sm:w-auto">
              {pending ? <Save className="size-4" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
              {isNe ? "बिक्री सुरक्षित गर्नुहोस्" : "Save Milk Sale"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
