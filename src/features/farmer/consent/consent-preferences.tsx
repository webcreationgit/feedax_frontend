"use client";

import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import { setConsentDecisionAction } from "./actions";
import type { ConsentDecision } from "./state";

/**
 * What the farmer has agreed to, and the switch to change it. Withdrawing is
 * as available as granting — consent that cannot be taken back is not consent.
 */
export function ConsentPreferences({
  decisions,
}: {
  decisions: readonly ConsentDecision[];
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<"updated" | "failed" | null>(null);
  const [pendingType, setPendingType] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  function change(decision: ConsentDecision, next: "granted" | "withdrawn") {
    if (decision.versionId === null) return;

    setFeedback(null);
    setPendingType(decision.typeId);

    startTransition(async () => {
      const result = await setConsentDecisionAction({
        typeId: decision.typeId,
        versionId: decision.versionId as number,
        decision: next,
      });

      setPendingType(null);
      setFeedback(result.success ? "updated" : "failed");

      if (result.success) router.refresh();
    });
  }

  return (
    <Card>
      <h2 className="flex items-center gap-2 text-base font-bold text-ink">
        <ShieldCheck className="size-4 text-brand-700" aria-hidden="true" />
        {t("farmer.consent.title")}
      </h2>
      <p className="mt-1 text-xs text-muted">{t("farmer.consent.description")}</p>

      {feedback && (
        <div className="mt-3">
          <Alert tone={feedback === "updated" ? "success" : "danger"}>
            {t(
              feedback === "updated"
                ? "farmer.consent.updated"
                : "farmer.consent.failed",
            )}
          </Alert>
        </div>
      )}

      {decisions.length === 0 ? (
        <div className="mt-3">
          <EmptyState compact title={t("farmer.consent.empty")} />
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {decisions.map((decision) => {
            const isRowPending = isPending && pendingType === decision.typeId;

            return (
              <li
                key={decision.typeId}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {locale === "ne" ? decision.nameNe : (decision.nameEn ?? decision.nameNe)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge tone={decision.grantedCurrent ? "success" : "neutral"}>
                      {t(
                        decision.grantedCurrent
                          ? "farmer.consent.granted"
                          : "farmer.consent.notGranted",
                      )}
                    </Badge>
                    {decision.decidedAt && (
                      <span>
                        {t("farmer.consent.decidedOn")}:{" "}
                        {formatBusinessDate(decision.decidedAt, locale)}
                      </span>
                    )}
                    {decision.versionId === null && (
                      <span>{t("farmer.consent.noVersion")}</span>
                    )}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={decision.grantedCurrent ? "ghost" : "primary"}
                  disabled={isRowPending || decision.versionId === null}
                  onClick={() =>
                    change(decision, decision.grantedCurrent ? "withdrawn" : "granted")
                  }
                  className="gap-1.5 border border-line"
                >
                  {isRowPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : decision.grantedCurrent ? (
                    <ShieldOff className="size-3.5" />
                  ) : (
                    <ShieldCheck className="size-3.5" />
                  )}
                  {t(
                    decision.grantedCurrent
                      ? "farmer.consent.withdraw"
                      : "farmer.consent.allow",
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
