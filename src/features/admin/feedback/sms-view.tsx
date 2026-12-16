"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";

import {
  retrySmsMessageAction,
  saveSmsTemplateAction,
  sendTestSmsAction,
  updateSmsProviderAction,
} from "./actions";

export interface SmsProviderRow {
  id: number;
  code: string;
  name: string;
  driver: string;
  sender_id: string | null;
  is_active: boolean;
  cost_per_sms: number | null;
  has_credentials: boolean;
}

export interface SmsTemplateRow {
  id: number;
  code: string;
  name: string;
  body_ne: string;
  body_en: string | null;
  description: string | null;
  is_active: boolean;
}

export interface SmsMessageRow {
  id: number;
  mobile: string;
  message: string;
  purpose: string | null;
  provider_code: string | null;
  status: string;
  attempts: number;
  response: string | null;
  cost: number | null;
  created_at: string | null;
}

export interface SmsStats {
  total_cost: number;
  failed_retryable: number;
  by_status: Array<{ status: string; aggregate: number; cost: number; segments: number }>;
}

export function SmsSettingsView({
  providers,
  templates,
  messages,
  stats,
}: {
  providers: SmsProviderRow[];
  templates: SmsTemplateRow[];
  messages: SmsMessageRow[];
  stats: SmsStats | null;
}) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<SmsTemplateRow | null>(null);
  const [, startTransition] = useTransition();

  const [testState, testAction, testPending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await sendTestSmsAction(prev, fd);
    if (res.success) { setMessage(res.message); setError(null); router.refresh(); }
    else setError(res.message);
    return res;
  }, null);

  const [templateState, templateAction, templatePending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await saveSmsTemplateAction(prev, fd);
    if (res.success) { setMessage(res.message); setError(null); setEditingTemplate(null); router.refresh(); }
    else setError(res.message);
    return res;
  }, null);

  function retry(id: number) {
    startTransition(async () => {
      const res = await retrySmsMessageAction(id);
      if (res.success) { setMessage(res.message); setError(null); router.refresh(); }
      else setError(res.message);
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "SMS सेटिङ र लग" : "SMS settings and logs"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "प्रदायक, टेम्पलेट, परीक्षण SMS र डेलिभरी इतिहास व्यवस्थापन।" : "Configure providers, templates, test SMS and monitor delivery history."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      {stats && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">{isNe ? "कुल लागत" : "Total cost"}</p>
            <p className="mt-1 text-lg font-bold text-ink">{Number(stats.total_cost ?? 0).toFixed(2)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">{isNe ? "पुनः प्रयास योग्य असफल" : "Retryable failed"}</p>
            <p className="mt-1 text-lg font-bold text-ink">{stats.failed_retryable}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase text-muted">{isNe ? "कुल सन्देश" : "Total messages"}</p>
            <p className="mt-1 text-lg font-bold text-ink">
              {stats.by_status.reduce((sum, row) => sum + Number(row.aggregate), 0)}
            </p>
          </Card>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {providers.map((provider) => (
          <ProviderForm key={provider.id} provider={provider} onError={setError} />
        ))}
      </div>

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">{isNe ? "परीक्षण SMS पठाउनुहोस्" : "Send test SMS"}</h2>
        {testState && !testState.success && <Alert tone="danger" className="mb-3">{testState.message}</Alert>}
        <form action={testAction} className="grid gap-4 sm:grid-cols-2">
          <FormField label={isNe ? "मोबाइल" : "Mobile"} htmlFor="sms-test-mobile" required>
            <Input id="sms-test-mobile" name="mobile" placeholder="+97798XXXXXXXX" required />
          </FormField>
          <FormField label={isNe ? "प्रदायक" : "Provider"} htmlFor="sms-test-provider">
            <Select id="sms-test-provider" name="provider" defaultValue="">
              <option value="">{isNe ? "देश अनुसार स्वतः" : "Auto by country"}</option>
              {providers.map((p) => <option key={p.id} value={p.code}>{p.name}</option>)}
            </Select>
          </FormField>
          <div className="sm:col-span-2">
            <FormField label={isNe ? "सन्देश" : "Message"} htmlFor="sms-test-msg" required>
              <Textarea id="sms-test-msg" name="message" rows={2} defaultValue="FEEDAX Mero Kisan test SMS" required />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={testPending}>{isNe ? "परीक्षण पठाउनुहोस्" : "Send test SMS"}</Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-bold text-ink">{isNe ? "SMS टेम्पलेटहरू" : "SMS templates"}</h2>
        {templateState && !templateState.success && <Alert tone="danger" className="mb-3">{templateState.message}</Alert>}
        <form key={editingTemplate?.id ?? "new"} action={templateAction} className="grid gap-4 sm:grid-cols-2">
          {editingTemplate && <input type="hidden" name="id" value={editingTemplate.id} />}
          {!editingTemplate && (
            <FormField label={isNe ? "कोड" : "Code"} htmlFor="tpl-code" required>
              <Input id="tpl-code" name="code" placeholder="custom_template" required />
            </FormField>
          )}
          <FormField label={isNe ? "नाम" : "Name"} htmlFor="tpl-name" required>
            <Input id="tpl-name" name="name" defaultValue={editingTemplate?.name ?? ""} required />
          </FormField>
          <FormField label={isNe ? "विवरण" : "Description"} htmlFor="tpl-desc">
            <Input id="tpl-desc" name="description" defaultValue={editingTemplate?.description ?? ""} />
          </FormField>
          <FormField label={isNe ? "स्थिति" : "Status"} htmlFor="tpl-active">
            <Select id="tpl-active" name="is_active" defaultValue={editingTemplate ? (editingTemplate.is_active ? "1" : "0") : "1"}>
              <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
              <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
            </Select>
          </FormField>
          <FormField label={isNe ? "नेपाली पाठ" : "Nepali body"} htmlFor="tpl-ne" required>
            <Textarea id="tpl-ne" name="body_ne" rows={2} defaultValue={editingTemplate?.body_ne ?? ""} required />
          </FormField>
          <FormField label={isNe ? "अंग्रेजी पाठ" : "English body"} htmlFor="tpl-en">
            <Textarea id="tpl-en" name="body_en" rows={2} defaultValue={editingTemplate?.body_en ?? ""} />
          </FormField>
          <div className="flex items-end gap-2 sm:col-span-2">
            <Button type="submit" loading={templatePending}>{isNe ? "टेम्पलेट सुरक्षित" : "Save template"}</Button>
            {editingTemplate && (
              <Button type="button" variant="secondary" onClick={() => setEditingTemplate(null)}>{isNe ? "रद्द" : "Cancel"}</Button>
            )}
          </div>
        </form>

        <div className="mt-4 divide-y divide-line rounded-xl border border-line">
          {templates.map((template) => (
            <div key={template.id} className="flex items-start justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{template.name} <span className="font-mono text-xs text-muted">{template.code}</span></p>
                <p className="truncate text-xs text-muted">{template.body_ne}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge tone={template.is_active ? "success" : "neutral"}>{template.is_active ? "active" : "inactive"}</Badge>
                <Button type="button" size="sm" variant="secondary" onClick={() => setEditingTemplate(template)}>{isNe ? "सम्पादन" : "Edit"}</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">{isNe ? "SMS डेलिभरी इतिहास" : "SMS delivery history"}</h2>
        </div>
        {messages.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "सन्देश छैन।" : "No SMS messages yet."} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2">{isNe ? "मोबाइल" : "Mobile"}</th>
                  <th className="px-3 py-2">{isNe ? "उद्देश्य" : "Purpose"}</th>
                  <th className="px-3 py-2">{isNe ? "प्रदायक" : "Provider"}</th>
                  <th className="px-3 py-2">{isNe ? "स्थिति" : "Status"}</th>
                  <th className="px-3 py-2">{isNe ? "प्रयास" : "Attempts"}</th>
                  <th className="px-3 py-2">{isNe ? "प्रतिक्रिया" : "Response"}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {messages.map((msg) => (
                  <tr key={msg.id} className="border-b border-line/60">
                    <td className="px-3 py-2 font-mono text-xs">{msg.mobile}</td>
                    <td className="px-3 py-2">{msg.purpose ?? "—"}</td>
                    <td className="px-3 py-2">{msg.provider_code ?? "—"}</td>
                    <td className="px-3 py-2">
                      <Badge tone={msg.status === "sent" ? "success" : msg.status === "failed" ? "danger" : "warning"}>{msg.status}</Badge>
                    </td>
                    <td className="px-3 py-2">{msg.attempts}</td>
                    <td className="max-w-[220px] truncate px-3 py-2 text-xs text-muted" title={msg.response ?? ""}>{msg.response ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      {msg.status === "failed" && msg.attempts < 3 && (
                        <Button type="button" size="sm" variant="secondary" onClick={() => retry(msg.id)}>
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

function ProviderForm({ provider, onError }: { provider: SmsProviderRow; onError: (message: string) => void }) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [state, action, pending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await updateSmsProviderAction(provider.id, prev, fd);
    if (res.success) router.refresh();
    else onError(res.message);
    return res;
  }, null);
  const isTwilio = provider.code === "twilio" || provider.driver === "twilio";

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">{provider.name} <span className="font-mono text-xs text-muted">{provider.code}</span></h2>
        <Badge tone={provider.has_credentials ? "success" : "warning"}>
          {provider.has_credentials ? (isNe ? "प्रमाणपत्र सेट छ" : "Credentials set") : (isNe ? "प्रमाणपत्र छैन" : "No credentials")}
        </Badge>
      </div>
      {state && !state.success && <Alert tone="danger" className="mb-3">{state.message}</Alert>}
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <FormField label={isNe ? "नाम" : "Name"} htmlFor={`p-name-${provider.id}`}>
          <Input id={`p-name-${provider.id}`} name="name" defaultValue={provider.name} />
        </FormField>
        <FormField label={isNe ? "प्रेषक ID" : "Sender ID"} htmlFor={`p-sender-${provider.id}`}>
          <Input id={`p-sender-${provider.id}`} name="sender_id" defaultValue={provider.sender_id ?? ""} />
        </FormField>
        <FormField label={isNe ? "स्थिति" : "Status"} htmlFor={`p-active-${provider.id}`}>
          <Select id={`p-active-${provider.id}`} name="is_active" defaultValue={provider.is_active ? "1" : "0"}>
            <option value="1">{isNe ? "सक्रिय" : "Active"}</option>
            <option value="0">{isNe ? "निष्क्रिय" : "Inactive"}</option>
          </Select>
        </FormField>
        <FormField label={isNe ? "प्रति SMS लागत" : "Cost per SMS"} htmlFor={`p-cost-${provider.id}`}>
          <Input id={`p-cost-${provider.id}`} name="cost_per_sms" type="number" step="0.0001" min="0" defaultValue={provider.cost_per_sms ?? ""} />
        </FormField>
        {isTwilio ? (
          <>
            <FormField label="Account SID" htmlFor={`p-sid-${provider.id}`}>
              <Input id={`p-sid-${provider.id}`} name="account_sid" placeholder="AC…" autoComplete="off" />
            </FormField>
            <FormField label="Auth token" htmlFor={`p-token-${provider.id}`}>
              <Input id={`p-token-${provider.id}`} name="auth_token" type="password" autoComplete="off" />
            </FormField>
            <FormField label={isNe ? "From नम्बर" : "From number"} htmlFor={`p-from-${provider.id}`}>
              <Input id={`p-from-${provider.id}`} name="from" placeholder="+1…" autoComplete="off" />
            </FormField>
          </>
        ) : (
          <FormField label="Sparrow token" htmlFor={`p-token-${provider.id}`}>
            <Input id={`p-token-${provider.id}`} name="token" type="password" autoComplete="off" />
          </FormField>
        )}
        <div className="sm:col-span-2">
          <p className="mb-2 text-xs text-muted">
            {isNe ? "खाली छोडिएका प्रमाणपत्र परिवर्तन हुँदैनन् र फ्रन्टएन्डमा देखाइँदैनन्।" : "Empty credential fields are left unchanged and are never shown in the frontend."}
          </p>
          <Button type="submit" loading={pending}>{isNe ? "प्रदायक सुरक्षित" : "Save provider"}</Button>
        </div>
      </form>
    </Card>
  );
}
