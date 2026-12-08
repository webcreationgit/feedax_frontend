import type { Metadata } from "next";

import { AccessMessage } from "@/components/auth/access-message";

export const metadata: Metadata = {
  title: "Sign-in required",
  robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
  return (
    <AccessMessage
      titleKey="auth.unauthorized.title"
      descriptionKey="auth.unauthorized.description"
      primaryHref="/login"
      primaryLabelKey="auth.backToLogin"
    />
  );
}
