"use client";

import { Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DataTableColumn } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";

import {
  createSupportCategoryAction,
  updateSupportCategoryAction,
} from "./actions";
import type { AdminSupportCategory } from "./types";

export function SupportCategoriesManager({
  categories,
}: {
  categories: AdminSupportCategory[];
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<AdminSupportCategory | null>(null);

  const [createState, createAction, createPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      const res = await createSupportCategoryAction(prev, fd);
      if (res.success) {
        setShowCreate(false);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const [editState, editAction, editPending] = useActionState(
    async (prev: AdminActionResult | null, fd: FormData) => {
      if (!editing) {
        return { success: false, message: "Select a category to edit." };
      }
      const res = await updateSupportCategoryAction(editing.id, prev, fd);
      if (res.success) {
        setEditing(null);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const columns: DataTableColumn<AdminSupportCategory>[] = [
    {
      key: "name",
      header: t("admin.columns.category"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">{r.name_ne}</p>
          {r.name_en && <p className="text-[11px] text-muted">{r.name_en}</p>}
        </div>
      ),
    },
    {
      key: "department",
      header: t("admin.columns.department"),
      cell: (r) => r.default_department ?? t("admin.value.notSet"),
    },
    {
      key: "status",
      header: t("admin.columns.status"),
      cell: (r) => (r.is_active ? t("admin.value.enabled") : t("admin.value.disabled")),
    },
    {
      key: "actions",
      header: t("admin.columns.actions"),
      cell: (r) => (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setEditing(r);
            setShowCreate(false);
          }}
          aria-label={`Edit ${r.name_ne}`}
        >
          <Pencil className="size-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">
            {t("admin.support.categoriesTitle")}
          </h1>
          <p className="text-xs text-muted">{t("admin.support.categoriesDescription")}</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setShowCreate((value) => !value);
            setEditing(null);
          }}
          className="bg-brand-600 text-white hover:bg-brand-700"
        >
          <Plus className="mr-1.5 size-4" />
          {t("admin.support.newCategory")}
        </Button>
      </div>

      {showCreate && (
        <Card className="border border-line bg-surface p-5">
          {createState && (
            <Alert tone={createState.success ? "success" : "danger"} className="mb-4">
              {createState.message}
            </Alert>
          )}
          <form action={createAction} className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name (NE)" htmlFor="cat_name_ne" required>
              <Input id="cat_name_ne" name="name_ne" required />
            </FormField>
            <FormField label="Name (EN)" htmlFor="cat_name_en">
              <Input id="cat_name_en" name="name_en" />
            </FormField>
            <FormField label={t("admin.columns.department")} htmlFor="cat_dept">
              <Input id="cat_dept" name="default_department" />
            </FormField>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                loading={createPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {editing && (
        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">Edit · {editing.name_ne}</h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
          {editState && !editState.success && (
            <Alert tone="danger" className="mb-4">
              {editState.message}
            </Alert>
          )}
          <form
            key={editing.id}
            action={editAction}
            className="grid gap-4 sm:grid-cols-3"
          >
            <FormField label="Name (NE)" htmlFor="edit_cat_ne" required>
              <Input
                id="edit_cat_ne"
                name="name_ne"
                required
                defaultValue={editing.name_ne}
              />
            </FormField>
            <FormField label="Name (EN)" htmlFor="edit_cat_en">
              <Input
                id="edit_cat_en"
                name="name_en"
                defaultValue={editing.name_en ?? ""}
              />
            </FormField>
            <FormField label={t("admin.columns.department")} htmlFor="edit_cat_dept">
              <Input
                id="edit_cat_dept"
                name="default_department"
                defaultValue={editing.default_department ?? ""}
              />
            </FormField>
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="is_active"
                value="1"
                defaultChecked={editing.is_active}
              />
              <span>{t("admin.value.enabled")}</span>
            </label>
            <div className="sm:col-span-3 flex justify-end">
              <Button
                type="submit"
                size="sm"
                loading={editPending}
                className="bg-brand-600 text-white hover:bg-brand-700"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card padded={false} className="overflow-hidden border border-line bg-surface">
        <DataTable
          columns={columns}
          rows={categories}
          rowKey={(r) => String(r.id)}
          caption={t("admin.support.categoriesTitle")}
          empty={<EmptyState compact title={t("admin.support.categoriesEmpty")} />}
        />
      </Card>
    </div>
  );
}
