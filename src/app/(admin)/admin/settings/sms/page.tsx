import { redirect } from "next/navigation";

export const instant = false;

export default function AdminLegacySmsSettingsRedirectPage() {
  redirect("/admin/settings/notifications");
}
