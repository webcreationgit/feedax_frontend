import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import { getHomePath } from "@/lib/auth/roles";

import { ForgotPasswordForm } from "./forgot-password-form";

export const instant = false;
export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const session = await getSession();
  if (session.status === "authenticated") {
    redirect(getHomePath(session.user.roles));
  }

  return <ForgotPasswordForm />;
}
