/** Shapes returned by /admin/ai endpoints, shared by pages and views. */

export interface AiSummaryCost {
  /** null means no priced usage yet — render "not measured", never zero. */
  value: number | null;
  priced_sessions: number;
}

export interface AiSummary {
  conversations: { total: number; active: number; last_7_days: number };
  escalations: { open: number };
  knowledge: { approved: number; pending: number };
  cost: AiSummaryCost;
  alerts: { open: number };
  agent: AiActiveAgent | null;
}

export interface AiActiveAgent {
  id: number;
  provider: string;
  agent_reference: string;
  agent_name: string;
  version_label: string | null;
  language: string;
  tts_model: string | null;
  activated_at: string | null;
}

export interface AiConversationRow {
  id: number;
  session_reference: string;
  channel: string;
  language: string;
  status: string;
  escalated_to_human: boolean;
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  messages_count: number;
  farmer: { farmer_code: string; full_name: string } | null;
}

export interface AiMessageRow {
  id: number;
  sender_type: string;
  message_type: string;
  content: string;
  stt_confidence: string | null;
  response_status: string | null;
  farmer_rating: number | null;
  created_at: string | null;
}

export interface AiTranscript {
  conversation: {
    id: number;
    session_reference: string;
    channel: string;
    language: string;
    status: string;
    started_at: string | null;
    ended_at: string | null;
    farmer: { farmer_code: string; full_name: string } | null;
  };
  messages: AiMessageRow[];
}

export interface AiKnowledgeRow {
  id: number;
  title_ne: string;
  title_en: string | null;
  question_ne: string;
  content_domain: string;
  approval_status: string;
  requires_expert_approval: boolean;
  version: number;
  approved_at: string | null;
  review_due_date: string | null;
  category: { id: number; name_ne: string; name_en: string | null } | null;
}

export interface AiEscalationRow {
  id: number;
  conversation_id: number;
  reason: string;
  status: string;
  support_ticket_id: number | null;
  created_at: string | null;
  resolved_at: string | null;
  farmer: { farmer_code: string; full_name: string } | null;
}

export interface AiUsageTypeTotal {
  usage_type: string;
  entries: number;
  seconds: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cost: number | null;
  priced_entries: number;
}

export interface AiUsageDay {
  day: string;
  entries: number;
  seconds: number | null;
  cost: number | null;
}

export interface AiUsageAlertRow {
  id: number;
  scope: string;
  farmer_id: number | null;
  period: string;
  threshold_type: string;
  threshold_value: number;
  observed_value: number;
  period_start: string | null;
  status: string;
}

export interface AiUsage {
  window_days: number;
  by_type: AiUsageTypeTotal[];
  daily: AiUsageDay[];
  alerts: AiUsageAlertRow[];
}

export interface AiPricingRateRow {
  id: number;
  provider: string;
  model_name: string | null;
  usage_type: string;
  unit: string;
  unit_price: number;
  currency: string;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
}

export interface AiUsageLimitRow {
  id: number;
  scope: string;
  period: string;
  max_interactions: number | null;
  max_cost: number | null;
  is_active: boolean;
}

export interface AiAgentRow {
  id: number;
  provider: string;
  agent_reference: string;
  agent_name: string;
  version_label: string | null;
  language: string;
  llm_model: string | null;
  stt_model: string | null;
  tts_model: string | null;
  is_active: boolean;
  activated_at: string | null;
  superseded_at: string | null;
}

export interface AiAgents {
  active: AiActiveAgent | null;
  configurations: AiAgentRow[];
}
