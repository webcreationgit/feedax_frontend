import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Usage limits"
      description="Caps that stop runaway conversations or spend."
      cards={2}
    />
  );
}
