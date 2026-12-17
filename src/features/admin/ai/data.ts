import {
  loadAdminArray,
  loadAdminItem,
  loadAdminList,
  queryString,
} from "@/features/admin/data";
import type { AdminListResult } from "@/features/admin/types";

import type {
  AiAgents,
  AiConversationRow,
  AiEscalationRow,
  AiKnowledgeRow,
  AiPricingRateRow,
  AiSummary,
  AiTranscript,
  AiUsage,
  AiUsageLimitRow,
} from "./types";

const PAGE_SIZE = 20;

export function loadAiSummary(): Promise<AiSummary | null> {
  return loadAdminItem<AiSummary>("/admin/ai/summary");
}

export function loadAiConversations(filters: {
  q: string;
  status: string;
  page: number;
  perPage?: number;
}): Promise<AdminListResult<AiConversationRow>> {
  const query = queryString({
    q: filters.q || undefined,
    status: filters.status || undefined,
    page: filters.page,
    per_page: filters.perPage ?? PAGE_SIZE,
  });

  return loadAdminList<AiConversationRow>(`/admin/ai/conversations?${query}`);
}

export function loadAiTranscript(id: number | string): Promise<AiTranscript | null> {
  return loadAdminItem<AiTranscript>(`/admin/ai/conversations/${id}`);
}

export function loadAiKnowledge(filters: {
  q: string;
  approvalStatus: string;
  page: number;
}): Promise<AdminListResult<AiKnowledgeRow>> {
  const query = queryString({
    q: filters.q || undefined,
    approval_status: filters.approvalStatus || undefined,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AiKnowledgeRow>(`/admin/ai/knowledge?${query}`);
}

export function loadAiEscalations(filters: {
  status: string;
  openOnly: boolean;
  page: number;
}): Promise<AdminListResult<AiEscalationRow>> {
  const query = queryString({
    status: filters.status || undefined,
    open: filters.openOnly ? 1 : undefined,
    page: filters.page,
    per_page: PAGE_SIZE,
  });

  return loadAdminList<AiEscalationRow>(`/admin/ai/escalations?${query}`);
}

export function loadAiUsage(days: number): Promise<AiUsage | null> {
  return loadAdminItem<AiUsage>(`/admin/ai/usage?days=${days}`);
}

export function loadAiPricingRates(): Promise<AiPricingRateRow[]> {
  return loadAdminArray<AiPricingRateRow>("/admin/ai/pricing-rates");
}

export function loadAiLimits(): Promise<AiUsageLimitRow[]> {
  return loadAdminArray<AiUsageLimitRow>("/admin/ai/limits");
}

export function loadAiAgents(): Promise<AiAgents | null> {
  return loadAdminItem<AiAgents>("/admin/ai/agents");
}
