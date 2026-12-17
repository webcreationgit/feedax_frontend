import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import {
  AdminFilterField,
  AdminFilters,
  adminSelectClassName,
} from "@/features/admin/admin-ui";
import { loadRegions } from "@/features/admin/farmers/data";
import { loadFeedBrands, loadFeedCategories } from "@/features/admin/feed/data";
import {
  compactQuery,
  readPage,
  readParam,
  type AdminSearchParams,
} from "@/features/admin/params";
import { loadReportData } from "@/features/admin/reports/data";
import { ReportDetailView } from "@/features/admin/reports/report-detail-view";
import { requireRole } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = {
  title: "Report Detail · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<AdminSearchParams>;
}) {
  const { report } = await params;
  await requireRole("admin", `/admin/reports/${report}`);

  const queryParams = await searchParams;
  const filters = {
    page: readPage(queryParams.page),
    from: readParam(queryParams.from, 10),
    to: readParam(queryParams.to, 10),
    farmerCode: readParam(queryParams.farmer_code),
    farmCode: readParam(queryParams.farm_code),
    animalCode: readParam(queryParams.animal_code),
    regionId: readParam(queryParams.region_id, 10),
    categoryId: readParam(queryParams.category_id, 10),
    brandId: readParam(queryParams.brand_id, 10),
    staffId: readParam(queryParams.staff_id, 10),
    status: readParam(queryParams.status),
    priority: readParam(queryParams.priority),
  };

  const [result, categories, brands, regions] = await Promise.all([
    loadReportData(report, filters),
    loadFeedCategories().catch(() => []),
    loadFeedBrands().catch(() => []),
    loadRegions().catch(() => []),
  ]);

  if (result.status === "forbidden") redirect("/forbidden");
  if (result.status !== "ok") notFound();

  const query = compactQuery({
    from: filters.from,
    to: filters.to,
    farmer_code: filters.farmerCode,
    farm_code: filters.farmCode,
    animal_code: filters.animalCode,
    region_id: filters.regionId,
    category_id: filters.categoryId,
    brand_id: filters.brandId,
    staff_id: filters.staffId,
    status: filters.status,
    priority: filters.priority,
  });

  const basePath = `/admin/reports/${encodeURIComponent(report)}`;

  return (
    <div className="space-y-5">
      <AdminFilters action={basePath} resetHref={basePath}>
        <AdminFilterField label="From" htmlFor="report-from">
          <input
            id="report-from"
            name="from"
            type="date"
            defaultValue={filters.from}
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="To" htmlFor="report-to">
          <input
            id="report-to"
            name="to"
            type="date"
            defaultValue={filters.to}
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Farmer code" htmlFor="report-farmer">
          <input
            id="report-farmer"
            name="farmer_code"
            defaultValue={filters.farmerCode}
            placeholder="FMR-0001"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Farm code" htmlFor="report-farm">
          <input
            id="report-farm"
            name="farm_code"
            defaultValue={filters.farmCode}
            placeholder="FRM-0001"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Animal code" htmlFor="report-animal">
          <input
            id="report-animal"
            name="animal_code"
            defaultValue={filters.animalCode}
            placeholder="ANM-0001"
            className={adminSelectClassName}
          />
        </AdminFilterField>
        {regions.length > 0 && (
          <AdminFilterField label="Region" htmlFor="report-region">
            <select
              id="report-region"
              name="region_id"
              defaultValue={filters.regionId}
              className={adminSelectClassName}
            >
              <option value="">All</option>
              {regions.map((region) => (
                <option key={region.id} value={String(region.id)}>
                  {region.name_en || region.name_ne}
                </option>
              ))}
            </select>
          </AdminFilterField>
        )}
        {categories.length > 0 && (
          <AdminFilterField label="Feed category" htmlFor="report-category">
            <select
              id="report-category"
              name="category_id"
              defaultValue={filters.categoryId}
              className={adminSelectClassName}
            >
              <option value="">All</option>
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {category.name_en || category.name_ne}
                </option>
              ))}
            </select>
          </AdminFilterField>
        )}
        {brands.length > 0 && (
          <AdminFilterField label="Brand" htmlFor="report-brand">
            <select
              id="report-brand"
              name="brand_id"
              defaultValue={filters.brandId}
              className={adminSelectClassName}
            >
              <option value="">All</option>
              {brands.map((brand) => (
                <option key={brand.id} value={String(brand.id)}>
                  {brand.brand_name}
                </option>
              ))}
            </select>
          </AdminFilterField>
        )}
        <AdminFilterField label="Status" htmlFor="report-status">
          <input
            id="report-status"
            name="status"
            defaultValue={filters.status}
            className={adminSelectClassName}
          />
        </AdminFilterField>
        <AdminFilterField label="Priority" htmlFor="report-priority">
          <input
            id="report-priority"
            name="priority"
            defaultValue={filters.priority}
            className={adminSelectClassName}
          />
        </AdminFilterField>
      </AdminFilters>

      <ReportDetailView
        code={report}
        report={result.report}
        basePath={basePath}
        query={query}
        page={result.page}
        lastPage={result.lastPage}
        total={result.total}
      />
    </div>
  );
}
