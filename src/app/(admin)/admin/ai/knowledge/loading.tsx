import { AiSectionSkeleton } from "@/features/admin/ai/ai-ui";

export default function Loading() {
  return (
    <AiSectionSkeleton
      title="Knowledge base"
      description="The assistant only answers from approved content. Veterinary and nutrition answers need expert sign-off."
      columns={["Question", "Domain", "Status", "Version", "Approved", ""]}
      filterFields={2}
    />
  );
}
