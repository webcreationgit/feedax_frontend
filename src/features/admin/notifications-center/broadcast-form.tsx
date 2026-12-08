"use client";

import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";

import { broadcastNotificationAction } from "./actions";

const audiences = ["all_farmers", "farmers", "staff", "all_users"] as const;

const audienceLabels: Record<(typeof audiences)[number], TranslationKey> = {
  all_farmers: "admin.notifications.audienceAllFarmers",
  farmers: "admin.notifications.audienceFarmers",
  staff: "admin.notifications.audienceStaff",
  all_users: "admin.notifications.audienceAllUsers",
};

export function BroadcastForm() {
  const { t } = useTranslation();
  const [audience, setAudience] = useState<string>("all_farmers");

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<{ targets: number; sent: number }> | null,
    FormData
  >(broadcastNotificationAction, null);

  return (
    <Card className="border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-ink">
          {t("admin.notifications.broadcastTitle")}
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          {t("admin.notifications.broadcastDescription")}
        </p>
      </div>

      {state && (
        <Alert tone={state.success ? "success" : "danger"} className="mb-4">
          {state.message}
        </Alert>
      )}

      <form action={formAction} className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={t("admin.notifications.audience")}
          htmlFor="broadcast_audience"
          required
        >
          <Select
            id="broadcast_audience"
            name="audience"
            required
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
          >
            {audiences.map((value) => (
              <option key={value} value={value}>
                {t(audienceLabels[value])}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label={t("admin.columns.notificationType")} htmlFor="broadcast_type" required>
          <Input
            id="broadcast_type"
            name="notification_type"
            required
            placeholder="announcement"
            list="broadcast-type-suggestions"
          />
          <datalist id="broadcast-type-suggestions">
            <option value="announcement" />
            <option value="farmer_onboarding" />
            <option value="support_ticket_message" />
            <option value="data_quality" />
          </datalist>
        </FormField>

        {audience === "farmers" && (
          <div className="sm:col-span-2">
            <FormField
              label={t("admin.notifications.farmerCodes")}
              htmlFor="broadcast_farmer_codes"
              required
              error={state?.errors?.farmer_codes?.[0]}
            >
              <Textarea
                id="broadcast_farmer_codes"
                name="farmer_codes"
                rows={2}
                required
                placeholder="FMR-0001, FMR-0002"
              />
            </FormField>
          </div>
        )}

        {audience === "staff" && (
          <FormField label={t("admin.notifications.staffRole")} htmlFor="broadcast_role">
            <Input
              id="broadcast_role"
              name="staff_role"
              placeholder={t("admin.filters.all")}
            />
          </FormField>
        )}

        <FormField
          label={t("admin.notifications.titleNe")}
          htmlFor="broadcast_title_ne"
          required
          error={state?.errors?.title_ne?.[0]}
        >
          <Input id="broadcast_title_ne" name="title_ne" required />
        </FormField>
        <FormField label={t("admin.notifications.titleEn")} htmlFor="broadcast_title_en">
          <Input id="broadcast_title_en" name="title_en" />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label={t("admin.notifications.messageNe")}
            htmlFor="broadcast_message_ne"
            required
          >
            <Textarea id="broadcast_message_ne" name="message_ne" rows={3} required />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField label={t("admin.notifications.messageEn")} htmlFor="broadcast_message_en">
            <Textarea id="broadcast_message_en" name="message_en" rows={3} />
          </FormField>
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <Button
            type="submit"
            loading={isPending}
            className="bg-brand-600 text-white hover:bg-brand-700"
          >
            {t("admin.notifications.sendBroadcast")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
