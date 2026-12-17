"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { SlideDrawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { dashboardLabel } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { SYSTEM_PERMISSIONS } from "./catalog";
import type { SystemRole } from "./types";

const PERMISSION_SECTIONS = [
  {
    title: "General",
    modules: ["Users & Security", "Farmers", "Farms", "Staff & Field Ops"],
  },
  {
    title: "Livestock & Operations",
    modules: ["Livestock", "Animal Health", "Feed & Nutrition", "Milk Production"],
  },
  {
    title: "Governance & Engagement",
    modules: ["Reports & Analytics", "Governance & Privacy", "Loyalty & Support"],
  },
] as const;

function shortActionLabel(permissionName: string): string {
  const parts = permissionName.split(".");
  const raw = parts[parts.length - 1] ?? permissionName;
  if (raw === "view" && parts.length > 2) {
    return parts
      .slice(1, -1)
      .join(" ")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function RestronpCheckbox({
  checked,
  indeterminate,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <label
      className={cn(
        "inline-flex select-none items-center gap-2 text-[13px] text-ink",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={indeterminate ? "mixed" : checked}
        disabled={disabled}
        onClick={onChange}
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded-[3px] border transition-colors",
          checked || indeterminate
            ? "border-brand-600 bg-brand-600 text-white"
            : "border-line bg-surface hover:border-brand-600",
        )}
      >
        {checked && <Check className="size-3 stroke-[3]" />}
        {!checked && indeterminate && <span className="h-0.5 w-2 bg-surface" />}
      </button>
      <span>{label}</span>
    </label>
  );
}

export function RoleDrawer({
  open,
  role,
  onClose,
}: {
  open: boolean;
  role: SystemRole | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEditing = role !== null;

  const [name, setName] = useState(role ? dashboardLabel(t, "role", role.name) : "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [selected, setSelected] = useState<string[]>(role?.permissions ?? []);
  const [notice, setNotice] = useState<string | null>(null);

  const togglePerm = (perm: string) => {
    setSelected((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const toggleMany = (perms: string[], enable: boolean) => {
    setSelected((prev) => {
      if (enable) return Array.from(new Set([...prev, ...perms]));
      const remove = new Set(perms);
      return prev.filter((p) => !remove.has(p));
    });
  };

  const handleSave = () => {
    const message =
      "Canonical roles are managed server-side. Assign these roles to users from Users Management.";
    setNotice(message);
    toast.info(message);
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit Role` : "New Role"}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border border-line bg-surface px-4 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-canvas"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            {isEditing ? "Update" : t("common.save")}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {notice && (
          <Alert tone="info" title="Backend Role Policy">
            {notice}
          </Alert>
        )}

        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-ink">
            Role Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={role?.isSystem}
            placeholder="e.g. Field Supervisor"
            className="h-10 w-full rounded border border-brand-600 bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-canvas"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-ink">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe this role's scope..."
            className="w-full rounded border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div className="space-y-6 pt-2">
          {PERMISSION_SECTIONS.map((section) => {
            const sectionPerms = SYSTEM_PERMISSIONS.filter((p) =>
              (section.modules as readonly string[]).includes(p.module),
            ).map((p) => p.name);
            const allSectionChecked =
              sectionPerms.length > 0 && sectionPerms.every((p) => selected.includes(p));
            const someSectionChecked =
              !allSectionChecked && sectionPerms.some((p) => selected.includes(p));

            return (
              <div key={section.title} className="space-y-2">
                <div className="flex justify-center pb-1">
                  <RestronpCheckbox
                    checked={allSectionChecked}
                    indeterminate={someSectionChecked}
                    onChange={() => toggleMany(sectionPerms, !allSectionChecked)}
                    label={section.title}
                  />
                </div>

                <div className="divide-y divide-gray-100 border-t border-line/70">
                  {section.modules.map((mod) => {
                    const modPerms = SYSTEM_PERMISSIONS.filter((p) => p.module === mod);
                    const modNames = modPerms.map((p) => p.name);
                    const allModChecked =
                      modNames.length > 0 && modNames.every((p) => selected.includes(p));
                    const someModChecked =
                      !allModChecked && modNames.some((p) => selected.includes(p));

                    return (
                      <div
                        key={mod}
                        className="flex flex-col gap-3 py-3 sm:flex-row sm:items-start"
                      >
                        <div className="w-48 shrink-0">
                          <RestronpCheckbox
                            checked={allModChecked}
                            indeterminate={someModChecked}
                            onChange={() => toggleMany(modNames, !allModChecked)}
                            label={mod}
                          />
                        </div>

                        <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2">
                          {modPerms.map((perm) => (
                            <RestronpCheckbox
                              key={perm.name}
                              checked={selected.includes(perm.name)}
                              onChange={() => togglePerm(perm.name)}
                              label={shortActionLabel(perm.name)}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SlideDrawer>
  );
}
