import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadPublicSettings } from "@/features/admin/settings/data";
import { getSession } from "@/lib/auth/session";

import { RegisterForm } from "./register-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Farmer registration",
  description:
    "Register as a farmer on FEEDAX – MERO KISAN and manage your farm, animals, milk and feed in one place.",
};

export default async function RegisterPage() {
  const [session, publicSettings] = await Promise.all([
    getSession(),
    loadPublicSettings(),
  ]);

  if (session.status === "authenticated") {
    redirect("/register/status");
  }

  return (
    <RegisterForm
      requireOtp={publicSettings.farmer_require_mobile_verification}
    />
  );
}
