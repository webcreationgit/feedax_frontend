"use client";

import {
  Bell,
  Mail,
  MessageSquare,
  Pencil,
  Save,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  updateNotificationRuleChannelsAction,
  updateNotificationRuleTemplatesAction,
} from "./actions";
import type {
  AdminNotificationChannels,
  AdminNotificationGroup,
  AdminNotificationRule,
  AdminNotificationTemplates,
} from "./types";

const channelDefs: Array<{
  key: keyof AdminNotificationChannels;
  label: string;
  Icon: LucideIcon;
}> = [
  { key: "in_app", label: "Internal", Icon: Bell },
  { key: "email", label: "Email", Icon: Mail },
  { key: "sms", label: "SMS", Icon: MessageSquare },
];

function copyTemplates(templates: AdminNotificationTemplates): AdminNotificationTemplates {
  return {
    in_app: { ...templates.in_app },
    email: { ...templates.email },
    sms: { ...templates.sms },
  };
}

export function NotificationRulesView({
  groups: initialGroups,
}: {
  groups: AdminNotificationGroup[];
}) {
  const [groups, setGroups] = useState(initialGroups);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "danger";
    message: string;
  } | null>(null);
  const [editing, setEditing] = useState<AdminNotificationRule | null>(null);
  const [draft, setDraft] = useState<AdminNotificationTemplates | null>(null);
  const [savingTemplates, setSavingTemplates] = useState(false);

  function replaceRule(updated: AdminNotificationRule) {
    setGroups((current) =>
      current.map((group) => ({
        ...group,
        rules: group.rules.map((rule) => (rule.key === updated.key ? updated : rule)),
      })),
    );
  }

  async function toggleChannel(
    rule: AdminNotificationRule,
    channel: keyof AdminNotificationChannels,
  ) {
    const key = `${rule.key}:${channel}`;
    setPendingKey(key);
    setFeedback(null);

    const channels = { ...rule.channels, [channel]: !rule.channels[channel] };
    const result = await updateNotificationRuleChannelsAction(rule.key, channels);

    if (result.success && result.data) {
      replaceRule(result.data);
    } else {
      setFeedback({
        tone: "danger",
        message: result.message || "Could not update the channel.",
      });
    }

    setPendingKey(null);
  }

  function openTemplates(rule: AdminNotificationRule) {
    setEditing(rule);
    setDraft(copyTemplates(rule.templates));
    setFeedback(null);
  }

  function closeTemplates() {
    if (savingTemplates) return;
    setEditing(null);
    setDraft(null);
  }

  function updateField<C extends keyof AdminNotificationTemplates>(
    channel: C,
    field: keyof AdminNotificationTemplates[C],
    value: string,
  ) {
    setDraft((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        [channel]: { ...previous[channel], [field]: value },
      } as AdminNotificationTemplates;
    });
  }

  async function saveTemplates() {
    if (!editing || !draft) return;

    setSavingTemplates(true);
    setFeedback(null);

    const result = await updateNotificationRuleTemplatesAction(editing.key, draft);

    setSavingTemplates(false);

    if (result.success && result.data) {
      replaceRule(result.data);
      setEditing(null);
      setDraft(null);
      setFeedback({ tone: "success", message: "Templates saved." });
    } else {
      setFeedback({
        tone: "danger",
        message: result.message || "Could not save templates.",
      });
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <Alert tone={feedback.tone}>{feedback.message}</Alert>
      )}

      {groups.map((group) => (
        <Card
          key={group.key}
          padded={false}
          className="overflow-hidden border border-line bg-surface"
        >
          <div className="flex flex-col gap-1 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-bold text-ink">{group.name}</h2>
              {group.description && (
                <p className="mt-0.5 text-xs text-muted">{group.description}</p>
              )}
            </div>
            <p className="text-xs text-muted">
              Toggle one or multiple channels per action
            </p>
          </div>

          <div className="divide-y divide-line">
            {group.rules.map((rule) => (
              <div
                key={rule.key}
                className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 max-w-xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-ink">{rule.name}</h3>
                    <span className="inline-flex items-center rounded-md bg-canvas px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                      To: {rule.recipient}
                    </span>
                  </div>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                    {rule.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap lg:shrink-0">
                  {channelDefs.map(({ key, label, Icon }) => {
                    const active = rule.channels[key];
                    const pending = pendingKey === `${rule.key}:${key}`;

                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        disabled={pendingKey !== null}
                        onClick={() => void toggleChannel(rule, key)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          active
                            ? "border-brand-600 bg-brand-50 text-brand-700"
                            : "border-line bg-surface text-muted hover:bg-canvas hover:text-ink"
                        }`}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                        {label}
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${
                            active ? "bg-brand-600" : "bg-line-strong"
                          }`}
                        />
                        {pending && <span className="sr-only">Updating</span>}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => openTemplates(rule)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                  >
                    <Pencil aria-hidden="true" className="size-3.5" />
                    Templates
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}

      <Dialog
        open={editing !== null && draft !== null}
        onClose={closeTemplates}
        title={editing ? `Edit Templates: ${editing.name}` : "Edit Templates"}
        description={editing ? groupNameFor(groups, editing.key) : undefined}
        size="lg"
        closeLabel="Close templates"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={savingTemplates}
              onClick={closeTemplates}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={savingTemplates}
              onClick={() => void saveTemplates()}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Save aria-hidden="true" className="mr-1.5 size-4" />
              {savingTemplates ? "Saving..." : "Save Templates"}
            </Button>
          </>
        }
      >
        {editing && draft && (
          <div className="space-y-5">
            <div className="rounded-control border border-line bg-canvas/60 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                Available placeholders
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {editing.placeholders.map((placeholder) => (
                  <code
                    key={placeholder}
                    className="rounded-md border border-brand-200 bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700"
                  >
                    {`{{${placeholder}}}`}
                  </code>
                ))}
              </div>
            </div>

            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <Bell aria-hidden="true" className="size-4" />
                Internal Notification Template
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Title (Nepali)" htmlFor="tpl-inapp-title-ne" required>
                  <Input
                    id="tpl-inapp-title-ne"
                    value={draft.in_app.title_ne}
                    onChange={(e) => updateField("in_app", "title_ne", e.target.value)}
                  />
                </FormField>
                <FormField label="Title (English)" htmlFor="tpl-inapp-title-en">
                  <Input
                    id="tpl-inapp-title-en"
                    value={draft.in_app.title_en}
                    onChange={(e) => updateField("in_app", "title_en", e.target.value)}
                  />
                </FormField>
              </div>
              <FormField label="Body (Nepali)" htmlFor="tpl-inapp-body-ne" required>
                <Textarea
                  id="tpl-inapp-body-ne"
                  rows={3}
                  value={draft.in_app.body_ne}
                  onChange={(e) => updateField("in_app", "body_ne", e.target.value)}
                />
              </FormField>
              <FormField label="Body (English)" htmlFor="tpl-inapp-body-en">
                <Textarea
                  id="tpl-inapp-body-en"
                  rows={3}
                  value={draft.in_app.body_en}
                  onChange={(e) => updateField("in_app", "body_en", e.target.value)}
                />
              </FormField>
            </section>

            <section className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <Mail aria-hidden="true" className="size-4" />
                Email Template
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Email Subject (Nepali)" htmlFor="tpl-email-subject-ne">
                  <Input
                    id="tpl-email-subject-ne"
                    value={draft.email.subject_ne}
                    onChange={(e) => updateField("email", "subject_ne", e.target.value)}
                  />
                </FormField>
                <FormField label="Email Subject (English)" htmlFor="tpl-email-subject-en">
                  <Input
                    id="tpl-email-subject-en"
                    value={draft.email.subject_en}
                    onChange={(e) => updateField("email", "subject_en", e.target.value)}
                  />
                </FormField>
              </div>
              <FormField label="Email Body (Nepali)" htmlFor="tpl-email-body-ne">
                <Textarea
                  id="tpl-email-body-ne"
                  rows={4}
                  value={draft.email.body_ne}
                  onChange={(e) => updateField("email", "body_ne", e.target.value)}
                />
              </FormField>
              <FormField label="Email Body (English)" htmlFor="tpl-email-body-en">
                <Textarea
                  id="tpl-email-body-en"
                  rows={4}
                  value={draft.email.body_en}
                  onChange={(e) => updateField("email", "body_en", e.target.value)}
                />
              </FormField>
            </section>

            <section className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
                <MessageSquare aria-hidden="true" className="size-4" />
                SMS Template
              </div>
              <FormField label="SMS Template (Nepali)" htmlFor="tpl-sms-ne">
                <Textarea
                  id="tpl-sms-ne"
                  rows={2}
                  value={draft.sms.body_ne}
                  onChange={(e) => updateField("sms", "body_ne", e.target.value)}
                />
              </FormField>
              <FormField label="SMS Template (English)" htmlFor="tpl-sms-en">
                <Textarea
                  id="tpl-sms-en"
                  rows={2}
                  value={draft.sms.body_en}
                  onChange={(e) => updateField("sms", "body_en", e.target.value)}
                />
              </FormField>
            </section>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function groupNameFor(groups: AdminNotificationGroup[], ruleKey: string): string {
  return groups.find((group) => group.rules.some((rule) => rule.key === ruleKey))?.name ?? "";
}
