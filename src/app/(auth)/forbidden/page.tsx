import type { Metadata } from "next";

import { AccessMessage } from "@/components/auth/access-message";

export const metadata: Metadata = {
  title: "Access denied",
  robots: { index: false, follow: false },
};

export default function ForbiddenPage() {
  return (
    <AccessMessage
      titleKey="auth.forbidden.title"
      descriptionKey="auth.forbidden.description"
      primaryHref="/login"
      primaryLabelKey="nav.login"
    />
  );
}
