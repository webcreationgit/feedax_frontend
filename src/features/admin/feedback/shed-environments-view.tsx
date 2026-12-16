"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";

import { saveShedEnvironmentAction } from "./actions";

export interface ShedEnvironmentRow {
  id: number;
  name_ne: string;
  name_en: string | null;
  is_active: boolean;
  display_order: number | null;
}

export function ShedEnvironmentsView({ environments }: { environments: ShedEnvironmentRow[] }) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [editing, setEditing] = useState<ShedEnvironmentRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [state, action, pending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveShedEnvironmentAction(prev, fd);
    if (res.success) {
      setMessage(res.message);
      setError(null);
      setEditing(null);
      router.refresh();
    } else {
      setError(res.message);
    }
    return res;
  }, null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "शेड वातावरण सेटिङ" : "Shed environment settings"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "फार्म फारममा देखिने शेड वातावरण विकल्पहरू थप्नुहोस् र सम्पादन गर्नुहोस्।" : "Manage the shed environment options shown in farm forms."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">
          {editing ? (isNe ? `सम्पादन: ${editing.name_ne}` : `Edit: ${editing.name_ne}`) : (isNe ? "नयाँ विकल्प" : "Add option")}
        </h2>
        {state && !state.success && <Alert tone="danger" className="mb-3">{state.message}</Alert>}
        <form key={editing?.id ?? "new"} action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <FormField label={isNe ? "नाम (नेपाली)" : "Name (Nepali)"} htmlFor="se-ne" required>
            <Input id="se-ne" name="name_ne" defaultValue={editing?.name_ne ?? ""} required />
          </FormField>
          <FormField label={isNe ? "नाम (अंग्रेजी)" : "Name (English)"} htmlFor="se-en">
            <Input id="se-en" name="name_en" defaultValue={editing?.name_en ?? ""} />
          </FormField>
          <FormField label={isNe ? "क्रम" : "Display order"} htmlFor="se-order">
            <Input id="se-order" name="display_order" type="number" min="0" defaultValue={editing?.display_order ?? environments.length} />
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="se-active">
            <Select id="se-active" name="is_active" defaultValue={editing ? (editing.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit" loading={pending}>{isNe ? "सुरक्षित" : "Save"}</Button>
            {editing && <Button type="button" variant="secondary" onClick={() => setEditing(null)}>{isNe ? "रद्द" : "Cancel"}</Button>}
          </div>
        </form>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
              <th className="px-3 py-2">{isNe ? "नेपाली" : "Nepali"}</th>
              <th className="px-3 py-2">{isNe ? "अंग्रेजी" : "English"}</th>
              <th className="px-3 py-2">{isNe ? "क्रम" : "Order"}</th>
              <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {environments.map((env) => (
              <tr key={env.id} className="border-b border-line/60">
                <td className="px-3 py-2 font-medium text-ink">{env.name_ne}</td>
                <td className="px-3 py-2">{env.name_en ?? "—"}</td>
                <td className="px-3 py-2">{env.display_order ?? 0}</td>
                <td className="px-3 py-2"><Badge tone={env.is_active ? "success" : "neutral"}>{env.is_active ? "active" : "inactive"}</Badge></td>
                <td className="px-3 py-2 text-right">
                  <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(env)}>{isNe ? "सम्पादन" : "Edit"}</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
