import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Assistant agent"
      description="Which provider agent answers farmers."
      cards={1}
      columns={["Agent", "Models", "Status", "Activated", ""]}
    />
  );
}
