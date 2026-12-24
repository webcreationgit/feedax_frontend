"use client";

import { ArrowLeft, Check, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createUserAction } from "./actions";
import type { ActionResponse, AdminUserDetail } from "./types";

const availableRoles = [
  {
    key: "admin",
    description: "Full platform administration (restricted to super administrators)",
  },
  {
    key: "manager",
    description: "Operational management and reporting oversight",
  },
  {
    key: "supervisor",
    description: "Supervises field staff, farmer verifications and follow-ups",
  },
  {
    key: "field_officer",
    description: "Daily farm visits, farmer registration and follow-ups",
  },
  {
    key: "technical_officer",
    description: "Livestock health diagnosis and technical advisory",
  },
  {
    key: "support_staff",
    description: "Customer service and helpline ticket resolution",
  },
  {
    key: "data_analyst",
    description: "Reports, data trends and quality oversight",
  },
  {
    key: "farmer",
    description: "Direct farmer portal access",
  },
] as const;

export function UserCreateForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const [selectedRoles, setSelectedRoles] = useState<string[]>(["field_officer"]);
  const [callingCode, setCallingCode] = useState("+977");
  const [countries, setCountries] = useState<Array<{ code: string; name_en: string; calling_code: string }>>([]);

  useEffect(() => {
    void fetch("/api/public/countries", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { countries?: Array<{ code: string; name_en: string; calling_code: string }> } | null) => {
        const list = payload?.countries ?? [];
        setCountries(list);
        if (list[0]?.calling_code) setCallingCode(list.find((c) => c.code === "NP")?.calling_code ?? list[0].calling_code);
      })
      .catch(() => undefined);
  }, []);
  const [state, formAction, isPending] = useActionState<
    ActionResponse<AdminUserDetail> | null,
    FormData
  >(async (prev, fd) => {
    const res = await createUserAction(prev, fd);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  useEffect(() => {
    if (state?.success && state.data) {
      router.push(`/admin/users/${state.data.id}`);
    }
  }, [state, router]);

  const toggleRole = (roleKey: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleKey)
        ? prev.filter((r) => r !== roleKey)
        : [...prev, roleKey],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/users"
            className={cn(
              buttonStyles({ variant: "ghost", size: "icon" }),
              "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
            )}
            aria-label={t("common.back")}
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {t("admin.users.createUserTitle")}
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              {t("admin.users.createUserSubtitle")}
            </p>
          </div>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      <form action={formAction} className="space-y-6">
        <Card className="border border-line bg-surface p-6">
          <div className="mb-6 border-b border-line pb-6">
            <h2 className="text-sm font-bold text-ink">Basic Information</h2>
            <p className="mt-0.5 text-xs text-muted">
              Enter the user&apos;s primary contact details. The mobile number is used as the login identifier.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              label={t("admin.users.nameLabel")}
              htmlFor="user-name"
              required
              error={state?.errors?.name?.[0]}
            >
              <Input
                id="user-name"
                name="name"
                required
                placeholder="e.g. Ram Bahadur Thapa"
                className="h-10"
              />
            </FormField>

            {countries.length > 1 && (
              <FormField label={t("admin.columns.country")} htmlFor="user-country">
                <Select id="user-country" value={callingCode} onChange={(e) => setCallingCode(e.target.value)}>
                  {countries.map((country) => (
                    <option key={country.code} value={country.calling_code}>
                      {country.name_en} ({country.calling_code})
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <input type="hidden" name="calling_code" value={callingCode} />

            <FormField
              label={t("admin.users.mobileLabel")}
              htmlFor="user-mobile"
              required
              hint={t("auth.mobile.hint")}
              error={state?.errors?.mobile?.[0]}
            >
              <Input
                id="user-mobile"
                name="mobile"
                required
                placeholder={t("auth.mobile.placeholder")}
                className="h-10 font-mono"
              />
            </FormField>

            <FormField
              label={t("admin.users.emailLabel")}
              htmlFor="user-email"
              error={state?.errors?.email?.[0]}
            >
              <Input
                id="user-email"
                name="email"
                type="email"
                placeholder="name@example.com"
                className="h-10"
              />
            </FormField>

            <FormField
              label={t("admin.users.languageLabel")}
              htmlFor="user-language"
            >
              <Select
                id="user-language"
                name="preferred_language"
                defaultValue="ne"
                className="h-10"
              >
                <option value="ne">नेपाली (Nepali)</option>
                <option value="en">English</option>
              </Select>
            </FormField>

            <FormField
              label={t("admin.users.passwordLabel")}
              htmlFor="user-password"
              hint="Leave blank if user will login using OTP verification"
              error={state?.errors?.password?.[0]}
              className="md:col-span-2"
            >
              <PasswordInput
                id="user-password"
                name="password"
                placeholder="Minimum 8 characters"
                showLabel={t("common.showPassword")}
                hideLabel={t("common.hidePassword")}
                className="h-10"
              />
            </FormField>
          </div>
        </Card>

        <Card className="border border-line bg-surface p-6">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-ink">Role Assignment *</h2>
            <p className="mt-0.5 text-xs text-muted">
              Select one or more administrative or operational roles to assign to this account.
            </p>
            {state?.errors?.roles?.[0] && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {state.errors.roles[0]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {availableRoles.map((role) => {
              const isChecked = selectedRoles.includes(role.key);
              return (
                <label
                  key={role.key}
                  onClick={() => toggleRole(role.key)}
                  className={cn(
                    "relative flex cursor-pointer flex-col justify-between rounded-control border p-3.5 transition-all select-none",
                    isChecked
                      ? "border-brand-500 bg-brand-50/40 text-brand-900 ring-2 ring-brand-500/20"
                      : "border-line bg-surface text-ink hover:border-line-strong hover:bg-canvas",
                  )}
                >
                  <input
                    type="checkbox"
                    name="roles"
                    value={role.key}
                    checked={isChecked}
                    readOnly
                    className="sr-only"
                  />
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">
                        {dashboardLabel(t, "role", role.key)}
                      </span>
                      <span
                        className={cn(
                          "grid size-4 place-items-center rounded border transition-colors",
                          isChecked
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-line-strong bg-surface",
                        )}
                      >
                        {isChecked && <Check className="size-3" />}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">
                      {role.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/admin/users"
            className={buttonStyles({ variant: "ghost", size: "md" })}
          >
            {t("common.cancel")}
          </Link>
          <Button
            type="submit"
            disabled={isPending || selectedRoles.length === 0}
            className="inline-flex items-center gap-2 bg-brand-600 px-6 font-medium text-white shadow-sm hover:bg-brand-700"
          >
            <UserPlus className="size-4" />
            <span>{isPending ? t("common.saving") : t("admin.users.createUserBtn")}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
