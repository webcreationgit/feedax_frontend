import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loadRecordRevisions } from "@/features/admin/data-quality/data";
import { RecordRevisionsView } from "@/features/admin/data-quality/revisions-view";
import {
  compactQuery,
  readEnumParam,
  readPage,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Record revisions · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["pending", "approved", "rejected"] as const;

export default async function AdminRecordRevisionsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/data-quality/revisions");

  if (!hasAdminPermission(user.roles, user.permissions, "data.quality.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const status = readEnumParam(params.status, statuses);
  const page = readPage(params.page);
  const result = await loadRecordRevisions(page, status);

  if (result.status === "forbidden") redirect("/forbidden");

  return (
    <RecordRevisionsView
      result={result}
      query={compactQuery({ status })}
    />
  );
}
