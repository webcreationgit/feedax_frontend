"use client";

import { TabLinkStrip } from "@/components/ui/tabs";
import { useTranslation } from "@/hooks/use-translation";

export function FarmerFeedTabs({
  activeTab,
  farmCode,
}: {
  activeTab: "today" | "plans" | "records" | "purchases";
  farmCode?: string;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const farmQuery = farmCode ? `&farm=${encodeURIComponent(farmCode)}` : "";

  return (
    <TabLinkStrip
      ariaLabel={isNe ? "दाना व्यवस्थापन खण्डहरू" : "Feed Management sections"}
      activeId={activeTab}
      items={[
        {
          id: "today",
          label: isNe ? "आजको दाना" : "Today's Feeding",
          href: `/farmer/feed?tab=today${farmQuery}`,
        },
        {
          id: "plans",
          label: isNe ? "दाना तालिका" : "Feeding Plans",
          href: `/farmer/feed?tab=plans${farmQuery}`,
        },
        {
          id: "records",
          label: isNe ? "दाना अभिलेख" : "Feeding Records",
          href: `/farmer/feed?tab=records${farmQuery}`,
        },
        {
          id: "purchases",
          label: isNe ? "दाना खरिद" : "Feed Purchases",
          href: `/farmer/feed?tab=purchases${farmQuery}`,
        },
      ]}
    />
  );
}
