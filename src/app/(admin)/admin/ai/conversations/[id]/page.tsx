import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { loadAiTranscript } from "@/features/admin/ai/data";
import { duration, StatusPill, timestamp } from "@/features/admin/ai/ai-ui";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";
import { cn } from "@/utils/cn";

export const instant = false;
export const metadata: Metadata = {
  title: "Transcript · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAiTranscriptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("admin", "/admin/ai/conversations");

  if (!hasAdminPermission(user.roles, user.permissions, "ai.transcripts.view")) {
    redirect("/forbidden");
  }

  const { id } = await params;
  const transcript = await loadAiTranscript(id);

  if (transcript === null) notFound();

  const { conversation, messages } = transcript;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title={conversation.farmer?.full_name ?? "Unknown farmer"}
        back={{ href: "/admin/ai/conversations", label: "Conversations" }}
        actions={<StatusPill value={conversation.status} />}
        description={`${timestamp(conversation.started_at)} · ${duration(
          conversation.ended_at && conversation.started_at
            ? Math.abs(
                Math.round(
                  (new Date(conversation.ended_at).getTime() -
                    new Date(conversation.started_at).getTime()) /
                    1000,
                ),
              )
            : null,
        )} · ${messages.length} messages · language ${conversation.language}`}
      />

      {messages.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            No messages were recorded for this session.
          </p>
        </Card>
      ) : (
        <ol className="space-y-3">
          {messages.map((message) => {
            const fromFarmer = message.sender_type === "farmer";

            return (
              <li
                key={message.id}
                className={cn("flex", fromFarmer ? "justify-start" : "justify-end")}
              >
                <div
                  className={cn(
                    "max-w-[42rem] rounded-card border px-4 py-3",
                    fromFarmer
                      ? "border-line bg-canvas"
                      : "border-brand-200 bg-brand-50",
                  )}
                >
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {fromFarmer ? "Farmer" : message.sender_type === "ai" ? "Assistant" : "Staff"}
                    {message.stt_confidence !== null && fromFarmer
                      ? ` · confidence ${Number(message.stt_confidence).toFixed(2)}`
                      : ""}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {message.content}
                  </p>
                  <p className="mt-1.5 text-[11px] text-subtle">
                    {timestamp(message.created_at)}
                    {message.response_status ? ` · ${message.response_status}` : ""}
                    {message.farmer_rating !== null ? ` · rated ${message.farmer_rating}/5` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
