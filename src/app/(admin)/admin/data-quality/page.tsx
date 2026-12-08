import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminDataQualityView } from "@/features/admin/data-quality-view";
import { loadAdminQualityFlags } from "@/features/admin/data";

import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Data quality · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["open", "reviewed_ok", "corrected", "dismissed"] as const;
const severities = ["low", "medium", "high"] as const;

export default async function AdminDataQualityPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/data-quality");

  if (!hasAdminPermission(user.roles, user.permissions, "data.quality.view")) {
    redirect("/forbidden");
  }

  const params = await searchParams;
  const requestedStatus = readParam(params.status, 20);
  const filters = {
    status:
      requestedStatus === "all" ? "" : readEnumParam(params.status, statuses) || "open",
    severity: readEnumParam(params.severity, severities),
    page: readPage(params.page),
  };
  const result = await loadAdminQualityFlags(filters);
  const query = compactQuery({
    status: filters.status,
    severity: filters.severity,
  });

  return <AdminDataQualityView result={result} filters={filters} query={query} />;
}
