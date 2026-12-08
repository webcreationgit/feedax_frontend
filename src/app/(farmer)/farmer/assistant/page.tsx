import type { Metadata } from "next";

import { loadAiConsentState } from "@/features/farmer/assistant/consent";
import { AssistantView } from "@/features/farmer/assistant/assistant-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "MERO KISAN AI · Farmer",
  robots: { index: false, follow: false },
};

export default async function FarmerAssistantPage() {
  const user = await requireRole("farmer", "/farmer/assistant");

  // Read once on the server so the consent card can be shown (with its Allow
  // button) before the farmer starts talking, not only after a failed call.
  const aiConsent = await loadAiConsentState(user.farmerCode);

  return <AssistantView aiConsent={aiConsent} />;
}
