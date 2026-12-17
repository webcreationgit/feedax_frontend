"use client";

import { ArrowLeft, Check, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { updateUserAction } from "./actions";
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

interface UserEditFormProps {
  user: AdminUserDetail;
}

export function UserEditForm({ user }: UserEditFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();

  const [selectedRoles, setSelectedRoles] = useState<string[]>(user.roles);
  const updateUserWithId = updateUserAction.bind(null, user.id);
  const [state, formAction, isPending] = useActionState<
    ActionResponse<AdminUserDetail> | null,
    FormData
  >(async (prev, fd) => {
    const res = await updateUserWithId(prev, fd);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  useEffect(() => {
    if (state?.success && state.data) {
      router.push(`/admin/users/${user.id}`);
    }
  }, [state, router, user.id]);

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
            href={`/admin/users/${user.id}`}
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
              {t("admin.users.editUserTitle")}: {user.name}
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              {t("admin.users.editUserSubtitle")}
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
          <h2 className="mb-4 text-sm font-bold text-ink">User Account Details</h2>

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
                defaultValue={user.name}
                required
                className="h-10"
              />
            </FormField>

            <FormField
              label={t("admin.users.mobileLabel")}
              htmlFor="user-mobile"
              hint="Mobile number cannot be altered directly"
            >
              <Input
                id="user-mobile"
                value={user.mobile}
                disabled
                className="h-10 bg-canvas font-mono text-muted"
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
                defaultValue={user.email ?? ""}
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
                defaultValue={user.preferred_language}
                className="h-10"
              >
                <option value="ne">नेपाली (Nepali)</option>
                <option value="en">English</option>
              </Select>
            </FormField>

            <FormField
              label={t("admin.filters.status")}
              htmlFor="user-status"
              className="md:col-span-2"
            >
              <Select
                id="user-status"
                name="status"
                defaultValue={user.status ?? "active"}
                className="h-10"
              >
                <option value="active">Active (सक्रिय)</option>
                <option value="inactive">Inactive (निष्क्रिय)</option>
                <option value="suspended">Suspended (निलम्बित)</option>
              </Select>
            </FormField>
          </div>
        </Card>

        <Card className="border border-line bg-surface p-6">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-ink">Role Assignment</h2>
            <p className="mt-0.5 text-xs text-muted">
              Adjust roles assigned to this account. Non-super administrators cannot assign administrative roles.
            </p>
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
            href={`/admin/users/${user.id}`}
            className={buttonStyles({ variant: "ghost", size: "md" })}
          >
            {t("common.cancel")}
          </Link>
          <Button
            type="submit"
            disabled={isPending || selectedRoles.length === 0}
            className="inline-flex items-center gap-2 bg-brand-600 px-6 font-medium text-white shadow-sm hover:bg-brand-700"
          >
            <Save className="size-4" />
            <span>{isPending ? t("common.saving") : t("common.save")}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
