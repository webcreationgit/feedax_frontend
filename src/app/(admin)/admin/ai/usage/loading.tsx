import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Usage and cost"
      description="What the assistant actually consumed. Tokens and cost stay blank when the provider does not report them."
      stats={4}
      columns={["Day", "Entries", "Measured time", "Estimated cost"]}
    />
  );
}
