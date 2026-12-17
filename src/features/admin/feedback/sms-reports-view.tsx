"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useTranslation } from "@/hooks/use-translation";

import { generateFarmSmsReportsAction, retryFarmSmsReportAction } from "./actions";

export interface FarmSmsReportRow {
  id: number;
  period_start: string | null;
  period_end: string | null;
  status: string;
  message_body: string | null;
  provider_code: string | null;
  sent_at: string | null;
  farmer?: { farmer_code?: string; full_name?: string; mobile?: string } | null;
}

export function SmsReportsView({
  reports,
  summary,
}: {
  reports: FarmSmsReportRow[];
  summary: { total: number; sent: number; failed: number } | null;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function generate() {
    startTransition(async () => {
      const res = await generateFarmSmsReportsAction();
      if (res.success) {
        setMessage(res.message);
        setError(null);
        router.refresh();
      } else setError(res.message);
    });
  }

  function retry(id: number) {
    startTransition(async () => {
      const res = await retryFarmSmsReportAction(id);
      if (res.success) { setMessage(res.message); setError(null); router.refresh(); }
      else setError(res.message);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">{isNe ? "स्वचालित १५-दिन SMS रिपोर्ट" : "Automated 15-day SMS reports"}</h1>
          <p className="mt-1 text-sm text-muted">
            {isNe ? "प्रति किसान र अवधि दोहोरिन नदिई १५ दिनको फार्म सारांश SMS रिपोर्ट।" : "Every 15 days, a farm summary SMS per farmer with duplicate prevention."}
          </p>
        </div>
        <Button type="button" onClick={generate} loading={pending}>
          {isNe ? "अहिले रिपोर्ट बनाउनुहोस्" : "Generate due reports now"}
        </Button>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      {summary && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4"><p className="text-xs uppercase text-muted">{isNe ? "कुल" : "Total"}</p><p className="text-lg font-bold text-ink">{summary.total}</p></Card>
          <Card className="p-4"><p className="text-xs uppercase text-muted">{isNe ? "पठाइएको" : "Sent"}</p><p className="text-lg font-bold text-ink">{summary.sent}</p></Card>
          <Card className="p-4"><p className="text-xs uppercase text-muted">{isNe ? "असफल" : "Failed"}</p><p className="text-lg font-bold text-ink">{summary.failed}</p></Card>
        </div>
      )}

      <Card padded={false} className="overflow-hidden">
        {reports.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "रिपोर्ट छैन।" : "No SMS reports yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2">{isNe ? "किसान" : "Farmer"}</th>
                  <th className="px-3 py-2">{isNe ? "अवधि" : "Period"}</th>
                  <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                  <th className="px-3 py-2">{isNe ? "सन्देश" : "Message"}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} className="border-b border-line/60">
                    <td className="px-3 py-2">
                      <p className="font-medium text-ink">{report.farmer?.full_name ?? "—"}</p>
                      <p className="font-mono text-xs text-muted">{report.farmer?.farmer_code ?? ""} · {report.farmer?.mobile ?? ""}</p>
                    </td>
                    <td className="px-3 py-2 text-xs">{report.period_start?.slice(0, 10)} → {report.period_end?.slice(0, 10)}</td>
                    <td className="px-3 py-2">
                      <Badge tone={report.status === "sent" ? "success" : report.status === "failed" ? "danger" : "warning"}>{report.status}</Badge>
                    </td>
                    <td className="max-w-[300px] truncate px-3 py-2 text-xs text-muted" title={report.message_body ?? ""}>{report.message_body ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      {report.status === "failed" && (
                        <Button type="button" size="sm" variant="secondary" onClick={() => retry(report.id)}>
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
  );
}
