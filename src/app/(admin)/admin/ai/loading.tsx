import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Overview"
      description="How often farmers talk to MERO KISAN, what it costs, and what needs attention."
      stats={6}
      cards={2}
    />
  );
}
