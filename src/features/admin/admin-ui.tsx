"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/hooks/use-translation";
import { formatNumber } from "@/lib/i18n/format";
import { cn } from "@/utils/cn";

import type { AdminListResult } from "./types";

export const adminSelectClassName =
  "h-9 rounded-control border border-line bg-surface px-2.5 text-sm text-ink transition-colors focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

interface AdminFilterFieldProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
}

export function AdminFilterField({ label, htmlFor, children }: AdminFilterFieldProps) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function buildFilterHref(action: string, form: HTMLFormElement): string {
  const params = new URLSearchParams();
  const data = new FormData(form);

  for (const [key, raw] of data.entries()) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (trimmed.length > 0) params.set(key, trimmed);
  }

  const suffix = params.toString();
  return suffix ? `${action}?${suffix}` : action;
}

/**
 * Navigates filter/search controls via Next.js App Router transitions so only
 * table data updates instead of reloading the entire browser document.
 */
export function useSoftFilterNavigation(action: string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const navigate = (href: string) => {
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(buildFilterHref(action, event.currentTarget));
  };

  const handleChange = (event: FormEvent<HTMLFormElement>) => {
    if (event.target instanceof HTMLSelectElement) {
      navigate(buildFilterHref(action, event.currentTarget));
    }
  };

  return { isPending, navigate, handleSubmit, handleChange };
}

export function AdminFilters({
  action,
  resetHref,
  children,
}: {
  action: string;
  resetHref: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { isPending, navigate, handleSubmit, handleChange } =
    useSoftFilterNavigation(action);

  return (
    <form
      action={action}
      method="get"
      onSubmit={handleSubmit}
      onChange={handleChange}
      aria-busy={isPending || undefined}
      className="flex flex-wrap items-end gap-2.5"
    >
      {children}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" loading={isPending}>
          {t("admin.filters.apply")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={(e) => {
            e.currentTarget.form?.reset();
            navigate(resetHref);
          }}
        >
          {t("admin.filters.reset")}
        </Button>
      </div>
    </form>
  );
}

function pageWindow(page: number, lastPage: number): Array<number | "gap"> {
  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }

  const pages = new Set([1, lastPage, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((item) => item >= 1 && item <= lastPage)
    .sort((left, right) => left - right);
  const items: Array<number | "gap"> = [];

  sorted.forEach((item, index) => {
    const previous = sorted[index - 1];

    if (previous !== undefined && item - previous > 1) items.push("gap");
    items.push(item);
  });

  return items;
}

function pageHref(basePath: string, query: Record<string, string>, page: number) {
  const params = new URLSearchParams(query);

  if (page > 1) params.set("page", String(page));
  else params.delete("page");

  const suffix = params.toString();

  return suffix ? `${basePath}?${suffix}` : basePath;
}

export function AdminPager({
  basePath,
  query,
  page,
  lastPage,
  total,
  perPage = 20,
}: {
  basePath: string;
  query: Record<string, string>;
  page: number;
  lastPage: number;
  total: number;
  perPage?: number;
}) {
  const { t, locale } = useTranslation();
  const items = pageWindow(page, Math.max(1, lastPage));
  const previousDisabled = page <= 1;
  const nextDisabled = page >= lastPage;

  return (
    <nav
      aria-label={t("admin.pagination.label")}
      className="flex flex-wrap items-center justify-between gap-3 pt-3"
    >
      <p className="text-xs text-muted">
        {t("admin.list.total")}:{" "}
        <span className="font-semibold text-ink">{formatNumber(total, locale)}</span>
      </p>
      <div className="flex items-center gap-1.5">
        {previousDisabled ? (
          <span
            aria-disabled="true"
            className="grid size-9 place-items-center rounded-lg text-subtle"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </span>
        ) : (
          <Link
            href={pageHref(basePath, query, page - 1)}
            scroll={false}
            aria-label={t("admin.pagination.previous")}
            className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-brand-600"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Link>
        )}

        {items.map((item, index) =>
          item === "gap" ? (
            <span
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-xs text-subtle"
            >
              …
            </span>
          ) : (
            <Link
              key={item}
              href={pageHref(basePath, query, item)}
              scroll={false}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "grid size-9 place-items-center rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50",
                item === page
                  ? "border-brand-600 bg-surface font-semibold text-brand-600"
                  : "border-transparent text-muted hover:border-line hover:bg-surface hover:text-ink",
              )}
            >
              {formatNumber(item, locale)}
            </Link>
          ),
        )}

        {nextDisabled ? (
          <span
            aria-disabled="true"
            className="grid size-9 place-items-center rounded-lg text-subtle"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </span>
        ) : (
          <Link
            href={pageHref(basePath, query, page + 1)}
            scroll={false}
            aria-label={t("admin.pagination.next")}
            className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-brand-600"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        )}

        <span className="ml-1 flex select-none items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-muted">
          {formatNumber(perPage, locale)} {locale === "ne" ? "प्रति पृष्ठ" : "/ page"}
        </span>
      </div>
    </nav>
  );
}

export function AdminListUnavailable({
  status,
}: {
  status: "forbidden" | "unavailable";
}) {
  const { t } = useTranslation();

  if (status === "forbidden") {
    return (
      <Alert tone="warning" title={t("admin.list.forbiddenTitle")}>
        {t("admin.list.forbiddenDescription")}
      </Alert>
    );
  }

  return (
    <Alert tone="danger" title={t("admin.list.unavailableTitle")}>
      {t("admin.list.unavailableDescription")}
    </Alert>
  );
}

interface AdminDirectoryProps<T> {
  title: string;
  description: string;
  basePath: string;
  query: Record<string, string>;
  result: AdminListResult<T>;
  filters: ReactNode;
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  emptyTitle: string;
}

/** Shared page frame for admin directories: filters, server table and paging. */
export function AdminDirectory<T>({
  title,
  description,
  basePath,
  query,
  result,
  filters,
  columns,
  rowKey,
  emptyTitle,
}: AdminDirectoryProps<T>) {
  const { t, locale } = useTranslation();

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        eyebrow={t("role.admin.title")}
        actions={
          result.status === "ok" ? (
            <Badge tone="brand">{formatNumber(result.total, locale)}</Badge>
          ) : undefined
        }
      />

      {filters}

      {result.status !== "ok" ? (
        <AdminListUnavailable status={result.status} />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <DataTable
            columns={columns}
            rows={result.rows}
            rowKey={rowKey}
            caption={title}
            empty={<EmptyState compact title={emptyTitle} />}
          />
          <AdminPager
            basePath={basePath}
            query={query}
            page={result.page}
            lastPage={result.lastPage}
            total={result.total}
          />
        </Card>
      )}
    </div>
  );
}
