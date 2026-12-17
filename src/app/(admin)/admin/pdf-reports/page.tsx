import { redirect } from "next/navigation";

/** PDF reports are now combined into the main Reports & PDF Exports page. */
export default function AdminPdfReportsPage() {
  redirect("/admin/reports?tab=pdf");
}
