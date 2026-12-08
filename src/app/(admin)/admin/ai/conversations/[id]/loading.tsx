import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Transcript"
      description="Loading the recorded conversation."
      cards={1}
    />
  );
}
