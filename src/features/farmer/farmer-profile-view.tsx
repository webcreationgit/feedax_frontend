"use client";

import {
  ChevronRight,
  Mail,
  MapPin,
  Milk,
  PawPrint,
  Phone,
  Warehouse,
  Wheat,
} from "lucide-react";
import Link from "next/link";

import { PhotoUploadControl } from "@/components/common/photo-upload";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import type { AdminAnimalRow } from "@/features/admin/animals/types";
import { adminAddressLabel } from "@/features/admin/format";
import type { AdminFarmerDetail, AdminFarmRow } from "@/features/admin/types";
import { ConsentPreferences } from "@/features/farmer/consent/consent-preferences";
import type { ConsentDecision } from "@/features/farmer/consent/state";
import { dashboardLabel, dashboardTone } from "@/features/dashboard/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

/**
 * Farmer-facing "My profile". Read-only personal details plus quick links to
 * the farmer's own farms / animals / milk / feed — no admin controls
 * (membership change, staff assignment, change-request review) and no
 * /admin/* links, which the previous shared admin view leaked into this page.
 */
export function FarmerProfileView({
  farmer,
  farms,
  animals,
  consentDecisions,
}: {
  farmer: AdminFarmerDetail;
  farms: AdminFarmRow[];
  animals: AdminAnimalRow[];
  consentDecisions: readonly ConsentDecision[];
}) {
  const { t, locale } = useTranslation();
  const photoSrc = farmer.has_photo
    ? `/api/photos/farmers/${encodeURIComponent(farmer.farmer_code)}`
    : null;
  const activeAnimals = animals.filter(
    (a) => !a.animal_status || a.animal_status === "active",
  ).length;

  const details: { label: string; value: React.ReactNode; dir?: "ltr" }[] = [
    { label: t("farmer.nav.farmerId"), value: farmer.farmer_code },
    { label: t("admin.columns.mobile"), value: farmer.mobile, dir: "ltr" },
    {
      label: t("admin.columns.alternateMobile"),
      value: farmer.alternate_mobile ?? t("admin.value.notSet"),
      dir: "ltr",
    },
    { label: t("admin.columns.email"), value: farmer.email ?? t("admin.value.notSet") },
    {
      label: t("admin.columns.type"),
      value: farmer.farmer_type
        ? dashboardLabel(t, "farmerType", farmer.farmer_type)
        : t("admin.value.notSet"),
    },
    {
      label: t("admin.columns.registration"),
      value: farmer.registration_date
        ? formatBusinessDate(farmer.registration_date, locale)
        : t("admin.value.notSet"),
    },
    {
      label: t("admin.settings.language"),
      value:
        (farmer.preferred_language ?? "ne").toLowerCase().startsWith("en")
          ? "English"
          : "नेपाली",
    },
    {
      label: t("dash.profile.membership"),
      value: farmer.membership_status ? (
        <Badge tone={dashboardTone(farmer.membership_status)}>
          {dashboardLabel(t, "membership", farmer.membership_status)}
        </Badge>
      ) : (
        t("admin.value.notSet")
      ),
    },
  ];

  const stats = [
    {
      icon: <Warehouse aria-hidden="true" />,
      label: t("farmer.nav.farms"),
      value: farms.length,
      href: "/farmer/farms",
    },
    {
      icon: <PawPrint aria-hidden="true" />,
      label: t("farmer.nav.animals"),
      value: animals.length,
      href: "/farmer/animals",
    },
    {
      icon: <PawPrint aria-hidden="true" />,
      label: t("farmer.panel.activeAnimals"),
      value: activeAnimals,
      href: "/farmer/animals",
    },
    {
      icon: <Milk aria-hidden="true" />,
      label: t("farmer.nav.milk"),
      value: null,
      href: "/farmer/milk",
    },
    {
      icon: <Wheat aria-hidden="true" />,
      label: t("farmer.nav.feed"),
      value: null,
      href: "/farmer/feed/records",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("farmer.nav.profile")}
        description={t("farmer.profile.description")}
        back={{ href: "/farmer/farms", label: t("farmer.nav.farms") }}
      />

      {/* Identity + personal information */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <Avatar name={farmer.full_name} src={photoSrc} size="lg" />
            <div>
              <h2 className="text-base font-bold text-ink">{farmer.full_name}</h2>
              <p className="mt-0.5 font-mono text-xs text-muted">{farmer.farmer_code}</p>
              {farmer.membership_status && (
                <Badge tone={dashboardTone(farmer.membership_status)} className="mt-1.5">
                  {dashboardLabel(t, "membership", farmer.membership_status)}
                </Badge>
              )}
            </div>
          </div>
          <PhotoUploadControl
            entity="farmers"
            code={farmer.farmer_code}
            hasPhoto={farmer.has_photo}
            alt={farmer.full_name}
          />
        </div>

        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="text-xs font-semibold text-muted">{d.label}</dt>
              <dd className="mt-0.5 font-medium break-words text-ink" dir={d.dir}>
                {d.value}
              </dd>
            </div>
          ))}
        </dl>
        {farmer.notes && (
          <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
            {farmer.notes}
          </p>
        )}
      </Card>

      {/* At a glance */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="block">
            <Card className="flex items-center gap-3 transition-colors hover:border-brand-600/40">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 [&>svg]:size-5">
                {s.icon}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs text-muted">{s.label}</span>
                <span className="block text-lg font-bold text-ink">
                  {s.value === null ? "—" : formatNumber(s.value, locale)}
                </span>
              </span>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* My farms */}
        <Card padded={false}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Warehouse className="size-4 text-brand-700" aria-hidden="true" />
              {t("farmer.nav.farms")} ({formatNumber(farms.length, locale)})
            </h2>
            <Link
              href="/farmer/farms"
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              {t("farmer.common.viewAll")}
            </Link>
          </div>
          {farms.length === 0 ? (
            <EmptyState compact title={t("farmer.panel.noFarms")} />
          ) : (
            <ul className="divide-y divide-line">
              {farms.map((farm) => (
                <li key={farm.farm_code}>
                  <Link
                    href={`/farmer/farms/${encodeURIComponent(farm.farm_code)}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-[#fafcfb]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {farm.farm_name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {farm.farm_code}
                        {farm.address
                          ? ` · ${adminAddressLabel(farm.address, locale)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {farm.farm_status && (
                        <Badge tone={dashboardTone(farm.farm_status)}>
                          {dashboardLabel(t, "farmStatus", farm.farm_status)}
                        </Badge>
                      )}
                      <ChevronRight className="size-4 text-muted" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* My animals */}
        <Card padded={false}>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <PawPrint className="size-4 text-brand-700" aria-hidden="true" />
              {t("farmer.nav.animals")} ({formatNumber(animals.length, locale)})
            </h2>
            <Link
              href="/farmer/animals"
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              {t("farmer.common.viewAll")}
            </Link>
          </div>
          {animals.length === 0 ? (
            <EmptyState compact title={t("farmer.animals.empty")} />
          ) : (
            <ul className="divide-y divide-line">
              {animals.slice(0, 8).map((a) => (
                <li key={a.animal_code}>
                  <Link
                    href={`/farmer/animals/${encodeURIComponent(a.animal_code)}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-[#fafcfb]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {a.animal_name || a.animal_code}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {a.animal_code}
                        {a.farm ? ` · ${a.farm.farm_name}` : ""}
                      </p>
                    </div>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* What the farmer has agreed to, with the option to change it */}
      <ConsentPreferences decisions={consentDecisions} />

      {/* Addresses (read-only for the farmer) */}
      <Card>
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <MapPin className="size-4 text-brand-700" aria-hidden="true" />
          {t("farmer.profile.addresses")}
        </h2>
        {farmer.addresses.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("farmer.profile.noAddresses")}</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {farmer.addresses.map((addr, i) => (
              <li
                key={addr.id ?? i}
                className="rounded-lg border border-line p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {addr.tole_or_village || t("admin.value.notSet")}
                  </span>
                  {addr.is_primary && (
                    <Badge tone="success">{t("farmer.profile.primary")}</Badge>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {adminAddressLabel(addr, locale) || t("admin.value.notSet")}
                </p>
                {addr.address_details && (
                  <p className="mt-1 text-xs text-muted">{addr.address_details}</p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-xs text-muted">
          <Phone className="size-3.5" aria-hidden="true" />
          <span dir="ltr">{farmer.mobile}</span>
          {farmer.email && (
            <>
              <Mail className="size-3.5" aria-hidden="true" /> {farmer.email}
            </>
          )}
        </p>
      </Card>
    </div>
  );
}
