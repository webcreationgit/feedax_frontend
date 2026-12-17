import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { loadAdminStaff } from "@/features/admin/data";
import {
  compactQuery,
  readEnumParam,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadSupportCategories, loadSupportTickets } from "@/features/admin/support/data";
import { SupportCategoriesManager } from "@/features/admin/support/support-categories";
import { SupportTicketTable } from "@/features/admin/support/support-ticket-table";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { requireRole } from "@/lib/auth/session";
import { cn } from "@/utils/cn";

export const instant = false;
export const metadata: Metadata = {
  title: "Support Tickets · Admin",
  robots: { index: false, follow: false },
};

const statuses = ["open", "in_progress", "resolved", "closed"] as const;
const priorities = ["low", "normal", "high", "urgent"] as const;

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const user = await requireRole("admin", "/admin/support");
  if (!hasAdminPermission(user.roles, user.permissions, "support.view")) {
    redirect("/forbidden");
  }
  const canManage = hasAdminPermission(user.roles, user.permissions, "support.manage");

  const params = await searchParams;
  const tab = readParam(params.tab) === "categories" ? "categories" : "tickets";

  if (tab === "categories") {
    if (!canManage) redirect("/forbidden");
    const categories = await loadSupportCategories();

    return (
      <div className="space-y-4">
        <TabNav active={tab} />
        <SupportCategoriesManager categories={categories} />
      </div>
    );
  }

  const filters = {
    q: readParam(params.q),
    status: readEnumParam(params.status, statuses),
    priority: readEnumParam(params.priority, priorities),
    categoryId: readParam(params.category_id, 10),
    assigneeUserId: readParam(params.assigned_to_user_id, 10),
    overdueOnly: readParam(params.overdue) === "1",
    page: readPage(params.page),
  };

  const [result, categories, staffResult] = await Promise.all([
    loadSupportTickets(filters),
    loadSupportCategories(),
    loadAdminStaff({ q: "", employmentStatus: "active", page: 1 }),
  ]);
  const query = compactQuery({
    q: filters.q,
    status: filters.status,
    priority: filters.priority,
    category_id: filters.categoryId,
    assigned_to_user_id: filters.assigneeUserId,
    ...(filters.overdueOnly ? { overdue: "1" } : {}),
  });

  return (
    <div className="space-y-4">
      <TabNav active={tab} />
      <SupportTicketTable
        result={result}
        filters={filters}
        query={query}
        categories={categories}
        staffOptions={staffResult.status === "ok" ? staffResult.rows : []}
      />
    </div>
  );
}

function TabNav({ active }: { active: "tickets" | "categories" }) {
  return (
    <nav className="flex flex-wrap gap-2 border-b border-line pb-2" aria-label="Support">
      <Link
        href="/admin/support"
        aria-current={active === "tickets" ? "page" : undefined}
        className={cn(
          "rounded-control px-3 py-1.5 text-sm font-medium transition-colors",
          active === "tickets"
            ? "bg-brand-50 text-brand-600"
            : "text-muted hover:bg-canvas hover:text-ink",
        )}
      >
        Tickets
      </Link>
      <Link
        href="/admin/support?tab=categories"
        aria-current={active === "categories" ? "page" : undefined}
        className={cn(
          "rounded-control px-3 py-1.5 text-sm font-medium transition-colors",
          active === "categories"
            ? "bg-brand-50 text-brand-600"
            : "text-muted hover:bg-canvas hover:text-ink",
        )}
      >
        Categories
      </Link>
    </nav>
  );
}
