import { redirect } from "next/navigation";

export const instant = false;

export default function AdminLegacySmsReportsRedirectPage() {
  redirect("/admin/settings/notifications?tab=schedule");
}
