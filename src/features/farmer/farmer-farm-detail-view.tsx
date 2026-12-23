"use client";

import {
  ArrowLeft,
  ChevronRight,
  HeartPulse,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Syringe,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import type { AdminAnimalRow } from "@/features/admin/animals/types";
import type { AdminFeedRecord } from "@/features/admin/feed/types";
import { adminAddressLabel } from "@/features/admin/format";
import type { AdminFarmDetail } from "@/features/admin/types";
import { dashboardLabel, dashboardTone } from "@/features/dashboard/labels";
import type {
  FarmerHealthOverview,
  FarmerReproductionOverview,
} from "@/features/farmer/clinical";
import { farmerEnumLabel, farmerStatusTone } from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

export function FarmerFarmDetailView({
  farm,
  animals,
  feedRecords,
  healthOverview,
  reproductionOverview,
  canEdit = true,
}: {
  farm: AdminFarmDetail;
  animals: AdminAnimalRow[];
  feedRecords: AdminFeedRecord[];
  healthOverview: FarmerHealthOverview | null;
  reproductionOverview: FarmerReproductionOverview | null;
  canEdit?: boolean;
}) {
  const { t, locale } = useTranslation();
  const encodedFarm = encodeURIComponent(farm.farm_code);
  const addressText = adminAddressLabel(farm.address, locale);
  const recentHealth = healthOverview?.records?.slice(0, 4) ?? [];
  const recentRepro = reproductionOverview?.records?.slice(0, 4) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={farm.farm_name}
        description={farm.farm_code}
        back={{ href: "/farmer/farms", label: t("farmer.nav.farms") }}
        actions={
          <>
            <Link
              href={`/farmer/farms/${encodedFarm}?view=finance`}
              className={buttonStyles({ variant: "secondary" })}
            >
              {locale === "ne" ? "आम्दानी–खर्च" : "Finances"}
            </Link>
            {canEdit && (
              <Link
                href={`/farmer/farms/${encodedFarm}/edit`}
                className={buttonStyles({ variant: "secondary" })}
              >
                <Pencil aria-hidden="true" />
                {t("farmer.farms.edit")}
              </Link>
            )}
            <Link
              href={`/farmer/animals/create?farm=${encodedFarm}`}
              className={buttonStyles()}
            >
              <Plus aria-hidden="true" />
              {t("farmer.animals.add")}
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {farm.farm_type && (
          <Badge tone="violet">{dashboardLabel(t, "farmType", farm.farm_type)}</Badge>
        )}
        {farm.farm_status && (
          <Badge tone={dashboardTone(farm.farm_status)}>
            {dashboardLabel(t, "farmStatus", farm.farm_status)}
          </Badge>
        )}
      </div>

      {/* Basic information */}
      <Card>
        <h2 className="text-base font-bold text-ink">{t("farmer.farms.basicInfo")}</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            <div>
              <dt className="text-xs font-semibold text-muted">
                {t("farmer.farms.address")}
              </dt>
              <dd className="font-medium text-ink">
                {addressText || t("admin.value.notSet")}
              </dd>
            </div>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted">
              {t("farmer.farms.animals")}
            </dt>
            <dd className="font-medium text-ink">
              {formatNumber(farm.animals_count ?? animals.length, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted">
              {t("farmer.farms.capacity")}
            </dt>
            <dd className="font-medium text-ink">
              {farm.livestock_capacity !== null && farm.livestock_capacity !== undefined
                ? formatNumber(farm.livestock_capacity, locale)
                : t("admin.value.notSet")}
            </dd>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-semibold text-muted">
                {t("farmer.farms.contactPerson")}
              </dt>
              <dd className="font-medium text-ink">
                {farm.contact_person || t("admin.value.notSet")}
                {farm.contact_phone ? ` · ${farm.contact_phone}` : ""}
              </dd>
            </div>
          </div>
        </dl>
        {farm.notes && (
          <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
            {farm.notes}
          </p>
        )}
      </Card>

      {/* Animals on this farm */}
      <Card padded={false}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">{t("farmer.animals.title")}</h2>
          <Link
            href={`/farmer/animals?farm=${encodedFarm}`}
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            {t("farmer.common.viewAll")}
          </Link>
        </div>

        {animals.length === 0 ? (
          <EmptyState compact title={t("farmer.animals.empty")} />
        ) : (
          <ul className="divide-y divide-line">
            {animals.slice(0, 8).map((animal) => {
              const encoded = encodeURIComponent(animal.animal_code);
              const breed = animal.breed
                ? locale === "ne"
                  ? animal.breed.name_ne
                  : animal.breed.name_en
                : (animal.animal_type_name ?? animal.animal_type);

              return (
                <li key={animal.animal_code}>
                  <Link
                    href={`/farmer/animals/${encoded}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-[#fafcfb]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {animal.animal_name || animal.animal_code}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {animal.animal_code}
                        {breed ? ` · ${breed}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {animal.animal_status && (
                        <Badge tone={farmerStatusTone(animal.animal_status)}>
                          {farmerEnumLabel(t, "animalStatus", animal.animal_status)}
                        </Badge>
                      )}
                      <ChevronRight className="size-4 text-muted" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Recent farm activity */}
      <Card>
        <h2 className="text-base font-bold text-ink">
          {t("farmer.farms.recentActivity")}
        </h2>
        {feedRecords.length === 0 &&
        recentHealth.length === 0 &&
        recentRepro.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("farmer.farms.noActivity")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {feedRecords.slice(0, 3).map((record) => (
              <li
                key={`feed-${record.id}`}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    {record.feed_name_snapshot}
                  </p>
                  <p className="text-xs text-muted">
                    {t("farmer.nav.feed")} ·{" "}
                    {record.start_date
                      ? formatBusinessDate(record.start_date, locale)
                      : "—"}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-ink">
                  {formatNumber(record.quantity, locale)}{" "}
                  {record.measurement_unit?.unit_symbol ?? ""}
                </span>
              </li>
            ))}
            {recentHealth.map((record) => (
              <li key={`health-${record.id}`} className="flex items-center gap-2 py-3">
                <HeartPulse
                  className="size-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">
                    {record.animal_name || record.animal_code || "—"}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {record.diagnosis ||
                      farmerEnumLabel(t, "healthCategory", record.health_category)}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted">
                  {record.record_date
                    ? formatBusinessDate(record.record_date, locale)
                    : "—"}
                </span>
              </li>
            ))}
            {recentRepro.map((record) => (
              <li key={`repro-${record.id}`} className="flex items-center gap-2 py-3">
                <Syringe className="size-4 shrink-0 text-violet-600" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">
                    {record.animal_name || record.animal_code || "—"}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {farmerEnumLabel(t, "reproductionEvent", record.event_type)}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted">
                  {record.event_date
                    ? formatBusinessDate(record.event_date, locale)
                    : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-3 text-sm">
          <Link
            href={`/farmer/milk?tab=add&farm=${encodedFarm}`}
            className="font-semibold text-brand-600 hover:underline"
          >
            {t("farmer.panel.recordMilk")}
          </Link>
          <Link
            href={`/farmer/feed/create?farm=${encodedFarm}`}
            className="font-semibold text-brand-800 hover:underline"
          >
            {t("farmer.panel.addFeed")}
          </Link>
          <Link
            href={`/farmer/health/create?farm=${encodedFarm}`}
            className="font-semibold text-brand-600 hover:underline"
          >
            {t("farmer.panel.addHealth")}
          </Link>
        </div>
      </Card>

      <Link
        href={`/farmer/animals?farm=${encodedFarm}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("farmer.nav.farms")}
      </Link>
    </div>
  );
}
