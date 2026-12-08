import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Escalations"
      description="Questions the assistant passed to a human."
      columns={["Farmer", "Reason", "Status", "Raised", "", ""]}
    />
  );
}
