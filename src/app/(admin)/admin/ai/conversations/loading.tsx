import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Conversations"
      description="Every recorded session. Transcripts open only for staff with transcript access."
      columns={["Farmer", "Status", "Started", "Duration", "Messages", ""]}
      filterFields={2}
    />
  );
}
