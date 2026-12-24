export interface PlanEntitlements {
  farm_access?: "single" | "multiple" | "unlimited";
  max_farms?: number | null;
  features?: Record<string, boolean>;
  ai_text_unlimited?: boolean;
  ai_text_limit?: number | null;
  ai_text_period?: string;
  ai_voice_unlimited?: boolean;
  ai_voice_minutes?: number | null;
  consultation_booking?: boolean;
  consultation_unlimited?: boolean;
  consultation_included?: number | null;
  consultation_period?: string;
  reports_standard?: boolean;
  reports_pdf?: boolean;
  reports_advanced?: boolean;
  reports_animal_profit?: boolean;
  reports_farm_profit?: boolean;
}

export function entitlementBenefitLines(
  entitlements: PlanEntitlements | null | undefined,
  isNe: boolean,
): string[] {
  const e = entitlements ?? {};
  const features = e.features ?? {};
  const lines: string[] = [];

  if (e.farm_access === "single") {
    lines.push(isNe ? "एउटा फार्म" : "Single farm");
  } else if (e.farm_access === "multiple") {
    lines.push(
      isNe
        ? `अधिकतम ${e.max_farms ?? 2} फार्म`
        : `Up to ${e.max_farms ?? 2} farms`,
    );
  } else {
    lines.push(isNe ? "असीमित फार्म" : "Unlimited farms");
  }

  const featureLabels: Array<[string, string, string]> = [
    ["animals", "पशु व्यवस्थापन", "Animal management"],
    ["feed", "दाना व्यवस्थापन", "Feed management"],
    ["health", "पशु स्वास्थ्य", "Animal health"],
    ["vaccination", "खोप र जुका", "Vaccination and deworming"],
    ["reproduction", "प्रजनन", "Reproduction"],
    ["milk", "दूध व्यवस्थापन", "Milk management"],
    ["finance", "फार्म वित्त", "Farm finance"],
    ["animal_finance", "पशुगत वित्त", "Individual animal finance"],
    ["consultation", "डाक्टर परामर्श", "Doctor consultation"],
    ["ai_assistant", "एआई सहायक", "AI assistant"],
    ["ai_voice", "आवाज सहायक", "AI voice assistant"],
    ["pdf_reports", "PDF रिपोर्ट", "PDF reports"],
    ["advanced_reports", "उन्नत रिपोर्ट", "Advanced reports"],
  ];

  for (const [key, ne, en] of featureLabels) {
    if (features[key] !== false) {
      lines.push(isNe ? ne : en);
    }
  }

  if (features.ai_assistant !== false) {
    lines.push(
      e.ai_text_unlimited !== false
        ? isNe
          ? "एआई प्रयोग: असीमित"
          : "AI usage: unlimited"
        : isNe
          ? `एआई प्रयोग: ${e.ai_text_limit ?? 0} / ${e.ai_text_period ?? "month"}`
          : `AI usage: ${e.ai_text_limit ?? 0} per ${e.ai_text_period ?? "month"}`,
    );
  }

  if (features.ai_voice !== false) {
    lines.push(
      e.ai_voice_unlimited !== false
        ? isNe
          ? "आवाज प्रयोग: असीमित"
          : "Voice usage: unlimited"
        : isNe
          ? `आवाज प्रयोग: ${e.ai_voice_minutes ?? 0} मिनेट`
          : `Voice usage: ${e.ai_voice_minutes ?? 0} minutes`,
    );
  }

  if (features.consultation !== false && e.consultation_booking !== false) {
    lines.push(
      e.consultation_unlimited !== false
        ? isNe
          ? "परामर्श भेट: असीमित समावेश"
          : "Consultations: unlimited included"
        : isNe
          ? `समावेश परामर्श: ${e.consultation_included ?? 0}`
          : `Included consultations: ${e.consultation_included ?? 0}`,
    );
  }

  return lines;
}
