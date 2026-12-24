"use client";

import {
  ArrowLeft,
  Baby,
  ClipboardList,
  HeartPulse,
  Milk,
  PawPrint,
  Syringe,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TabStrip } from "@/components/ui/tabs";
import type {
  AdminAnimalDetail,
  AdminAnimalProfileSummary,
  AdminCalvingRecord,
  AdminHealthRecord,
  AdminReproductiveRecord,
  AdminVaccination,
} from "@/features/admin/animals/types";
import { farmerEnumLabel, farmerStatusTone } from "@/features/farmer/labels";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate, formatNumber } from "@/lib/i18n/format";

type AnimalTab = "info" | "health" | "feed" | "milk" | "reproduction" | "finance" | "history";

export function FarmerAnimalDetailsView({
  animal,
  profileSummary,
  healthRecords,
  vaccinations,
  reproductiveRecords,
  calvingRecords,
}: {
  animal: AdminAnimalDetail;
  profileSummary: AdminAnimalProfileSummary | null;
  healthRecords: AdminHealthRecord[];
  vaccinations: AdminVaccination[];
  reproductiveRecords: AdminReproductiveRecord[];
  calvingRecords: AdminCalvingRecord[];
}) {
  const { t, locale } = useTranslation();
  const [tab, setTab] = useState<AnimalTab>("info");

  const encodedAnimal = encodeURIComponent(animal.animal_code);
  const encodedFarm = animal.farm?.farm_code
    ? encodeURIComponent(animal.farm.farm_code)
    : "";

  const breedLabel = animal.breed
    ? locale === "ne"
      ? animal.breed.name_ne
      : animal.breed.name_en
    : (animal.animal_type_other ?? animal.animal_type_name ?? animal.animal_type ?? "—");

  const dairyEligible =
    animal.gender === "female" &&
    ["cow", "buffalo", "goat", "cattle"].includes((animal.animal_type ?? "").toLowerCase());
  const tabs: Array<{ id: AnimalTab; label: string }> = [
    { id: "info", label: t("farmer.panel.overview") },
    { id: "health", label: t("farmer.nav.health") },
    { id: "feed", label: locale === "ne" ? "दाना" : "Feeding" },
    ...(dairyEligible ? [{ id: "milk" as const, label: t("farmer.nav.milk") }] : []),
    ...(animal.gender === "female"
      ? [{ id: "reproduction" as const, label: t("farmer.nav.reproduction") }]
      : []),
    { id: "finance", label: locale === "ne" ? "वित्त" : "Finance" },
    { id: "history", label: locale === "ne" ? "इतिहास" : "History" },
  ];

  const milkRecent = profileSummary?.milk?.recent ?? [];
  const feedRecords = profileSummary?.feed_records ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/farmer/animals"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("farmer.animals.title")}
        </Link>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/farmer/animals/${encodedAnimal}?view=finance`}
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            {locale === "ne" ? "आम्दानी–खर्च" : "Finances"}
          </Link>
          <Link
            href={`/farmer/animals/${encodedAnimal}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-[#f8faf9]"
          >
            <ClipboardList className="size-3.5" aria-hidden="true" />
            {t("farmer.animals.edit")}
          </Link>
          {dairyEligible && (
          <Link
            href={`/farmer/milk?tab=add&farm=${encodedFarm}&animal=${encodedAnimal}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#008f5b]"
          >
            <Milk className="size-3.5" aria-hidden="true" />
            {t("farmer.panel.recordMilk")}
          </Link>
          )}
          <Link
            href={`/farmer/health/create?farm=${encodedFarm}&animal=${encodedAnimal}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-[#f8faf9]"
          >
            <HeartPulse className="size-3.5 text-rose-600" aria-hidden="true" />
            {t("farmer.panel.addHealth")}
          </Link>
        </div>
      </div>

      {/* Animal Profile Hero */}
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {animal.has_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/photos/animals/${encodedAnimal}`}
                alt={animal.animal_name || animal.animal_code}
                className="size-20 shrink-0 rounded-2xl border border-line object-cover sm:size-24"
              />
            ) : (
              <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-[#f3fbf7] text-brand-600 sm:size-24">
                <PawPrint className="size-9" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                  {animal.animal_name || animal.animal_code}
                </h1>
                {animal.animal_status && (
                  <Badge tone={farmerStatusTone(animal.animal_status)}>
                    {farmerEnumLabel(t, "animalStatus", animal.animal_status)}
                  </Badge>
                )}
              </div>
              <p className="font-mono text-xs text-muted">{animal.animal_code}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge tone="violet">{breedLabel}</Badge>
                {animal.gender && (
                  <Badge tone="neutral">
                    {farmerEnumLabel(t, "gender", animal.gender)}
                  </Badge>
                )}
                {animal.ear_tag_number && (
                  <Badge tone="info" className="gap-1">
                    <Tag className="size-3" aria-hidden="true" />
                    {t("farmer.panel.earTag")}: {animal.ear_tag_number}
                  </Badge>
                )}
                {animal.lactation_status && (
                  <Badge tone="info">
                    {farmerEnumLabel(t, "lactation", animal.lactation_status)}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f8faf9] p-3.5 text-xs sm:min-w-[260px]">
            <div>
              <p className="font-semibold uppercase tracking-wide text-muted">
                {t("admin.columns.farm")}
              </p>
              {animal.farm ? (
                <Link
                  href={`/farmer/farms/${encodeURIComponent(animal.farm.farm_code)}`}
                  className="mt-0.5 block truncate font-bold text-brand-600 hover:underline"
                >
                  {animal.farm.farm_name}
                </Link>
              ) : (
                <p className="mt-0.5 font-semibold text-ink">—</p>
              )}
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-muted">
                {t("admin.columns.dateOfBirth")}
              </p>
              <p className="mt-0.5 font-semibold text-ink">
                {animal.date_of_birth
                  ? formatBusinessDate(animal.date_of_birth, locale)
                  : animal.approximate_age_months !== null
                    ? `${formatNumber(animal.approximate_age_months, locale)} ${t("farmer.animals.monthsShort")}`
                    : t("admin.value.notSet")}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <TabStrip
        ariaLabel={t("farmer.nav.animals")}
        items={tabs}
        value={tab}
        onChange={setTab}
      />

      {/* Tab Content */}
      {tab === "info" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="text-base font-bold text-ink">{t("farmer.panel.overview")}</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-semibold text-muted">
                  {t("admin.columns.breed")}
                </dt>
                <dd className="mt-1 font-medium text-ink">{breedLabel}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  {t("admin.columns.gender")}
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {farmerEnumLabel(t, "gender", animal.gender)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  {t("admin.columns.lactation")}
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {farmerEnumLabel(t, "lactation", animal.lactation_status)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  {t("admin.columns.registration")}
                </dt>
                <dd className="mt-1 font-medium text-ink">
                  {animal.registration_date
                    ? formatBusinessDate(animal.registration_date, locale)
                    : "—"}
                </dd>
              </div>
              {animal.dam && (
                <div>
                  <dt className="text-xs font-semibold text-muted">Mother</dt>
                  <dd className="mt-1 font-medium text-brand-600">
                    <Link
                      href={`/farmer/animals/${encodeURIComponent(animal.dam.animal_code)}`}
                    >
                      {animal.dam.animal_name || animal.dam.animal_code}
                    </Link>
                  </dd>
                </div>
              )}
              {animal.notes && (
                <div className="col-span-2">
                  <dt className="text-xs font-semibold text-muted">
                    {t("admin.columns.notes")}
                  </dt>
                  <dd className="mt-1 text-ink">{animal.notes}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-ink">
              {t("farmer.panel.quickActions")}
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href={`/farmer/milk?tab=add&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="flex items-center gap-2.5 rounded-xl border border-[#bfe8d3] bg-[#f3fbf7] px-4 py-3 text-sm font-bold text-[#008755] hover:bg-[#e5f7ee]"
              >
                <Milk className="size-4" aria-hidden="true" />
                {t("farmer.panel.recordMilk")}
              </Link>
              <Link
                href={`/farmer/feed/create?farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 hover:bg-amber-100"
              >
                <ClipboardList className="size-4" aria-hidden="true" />
                {t("farmer.panel.addFeed")}
              </Link>
              <Link
                href={`/farmer/health/create?type=vaccination&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 hover:bg-blue-100"
              >
                <Syringe className="size-4" aria-hidden="true" />
                {t("farmer.panel.addVaccination")}
              </Link>
              <Link
                href={`/farmer/reproduction?tab=add&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-bold text-violet-800 hover:bg-violet-100"
              >
                <Baby className="size-4" aria-hidden="true" />
                {t("farmer.panel.addReproduction")}
              </Link>
            </div>
          </Card>
        </div>
      )}

      {tab === "milk" && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">{t("farmer.nav.milk")}</h2>
              {profileSummary?.milk?.total_litres !== undefined && (
                <p className="text-xs text-muted">
                  {t("dash.milk.total")}:{" "}
                  <strong>
                    {formatNumber(profileSummary.milk.total_litres, locale, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    L
                  </strong>
                </p>
              )}
            </div>
            <Link
              href={`/farmer/milk?tab=add&farm=${encodedFarm}&animal=${encodedAnimal}`}
              className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-[#008f5b]"
            >
              + {t("farmer.panel.recordMilk")}
            </Link>
          </div>

          {milkRecent.length === 0 ? (
            <EmptyState compact title={t("farmer.panel.milk.noRecords")} />
          ) : (
            <div className="divide-y divide-line">
              {milkRecent.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {item.production_date
                        ? formatBusinessDate(item.production_date, locale)
                        : "—"}
                      {item.session ? ` · ${item.session}` : ""}
                    </p>
                    {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {item.entry_status && (
                      <Badge tone={farmerStatusTone(item.entry_status)}>
                        {farmerEnumLabel(t, "milkStatus", item.entry_status)}
                      </Badge>
                    )}
                    <span className="font-bold text-ink">
                      {item.quantity_litres !== null
                        ? `${formatNumber(item.quantity_litres, locale)} L`
                        : "—"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "feed" && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">{t("farmer.nav.feed")}</h2>
            <Link
              href={`/farmer/feed/create?farm=${encodedFarm}&animal=${encodedAnimal}`}
              className="rounded-xl bg-brand-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-900"
            >
              + {t("farmer.panel.addFeed")}
            </Link>
          </div>

          {feedRecords.length === 0 ? (
            <EmptyState compact title={t("farmer.panel.feed.noRecords")} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {feedRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-line bg-[#fafcfb] p-3.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-ink">{rec.feed_name_snapshot}</p>
                    <Badge tone={rec.end_date ? "neutral" : "success"}>
                      {formatNumber(rec.quantity, locale)}{" "}
                      {rec.measurement_unit?.unit_symbol ?? ""}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {rec.start_date ? formatBusinessDate(rec.start_date, locale) : "—"}
                    {rec.end_date ? ` → ${formatBusinessDate(rec.end_date, locale)}` : ""}
                  </p>
                  {rec.notes && <p className="mt-1 text-xs text-muted">{rec.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "health" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                {t("admin.animal.tab.health")}
              </h2>
              <Link
                href={`/farmer/health/create?farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                + {t("farmer.panel.addHealth")}
              </Link>
            </div>
            {healthRecords.length === 0 ? (
              <EmptyState compact title={t("farmer.health.empty")} />
            ) : (
              <div className="divide-y divide-line">
                {healthRecords.map((hr) => (
                  <div key={hr.id} className="space-y-1 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-ink">
                        {hr.diagnosis ||
                          farmerEnumLabel(t, "healthCategory", hr.health_category)}
                      </p>
                      {hr.health_status && (
                        <Badge tone={farmerStatusTone(hr.health_status)}>
                          {farmerEnumLabel(t, "healthStatus", hr.health_status)}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      {hr.record_date ? formatBusinessDate(hr.record_date, locale) : "—"}
                      {hr.treatment ? ` · ${hr.treatment}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                {t("admin.animal.tab.vaccinations")}
              </h2>
              <Link
                href={`/farmer/health/create?type=vaccination&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                + {t("farmer.panel.addVaccination")}
              </Link>
            </div>
            {vaccinations.length === 0 ? (
              <EmptyState compact title={t("farmer.health.dueEmpty")} />
            ) : (
              <div className="divide-y divide-line">
                {vaccinations.map((vac) => (
                  <div
                    key={vac.id}
                    className="flex items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-ink">{vac.vaccine_name}</p>
                      <p className="text-xs text-muted">
                        {vac.vaccination_date
                          ? formatBusinessDate(vac.vaccination_date, locale)
                          : "—"}
                      </p>
                    </div>
                    {vac.next_due_date && (
                      <Badge tone={vac.is_due ? "warning" : "info"}>
                        {t("farmer.health.dueOn")}:{" "}
                        {formatBusinessDate(vac.next_due_date, locale)}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "reproduction" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                {t("farmer.reproduction.recordsTitle")}
              </h2>
              <Link
                href={`/farmer/reproduction?tab=add&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                + {t("farmer.panel.addReproduction")}
              </Link>
            </div>
            {reproductiveRecords.length === 0 ? (
              <EmptyState compact title={t("farmer.reproduction.empty")} />
            ) : (
              <div className="divide-y divide-line">
                {reproductiveRecords.map((rep) => (
                  <div key={rep.id} className="space-y-1 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-ink">
                        {farmerEnumLabel(t, "reproductionEvent", rep.event_type)}
                      </p>
                      {rep.pregnancy_status && (
                        <Badge tone={farmerStatusTone(rep.pregnancy_status)}>
                          {farmerEnumLabel(t, "pregnancyStatus", rep.pregnancy_status)}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      {rep.event_date ? formatBusinessDate(rep.event_date, locale) : "—"}
                      {rep.expected_calving_date
                        ? ` · ${t("farmer.reproduction.expectedCalving")}: ${formatBusinessDate(
                            rep.expected_calving_date,
                            locale,
                          )}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                {t("farmer.reproduction.calvingsTitle")}
              </h2>
              <Link
                href={`/farmer/reproduction?tab=calving&farm=${encodedFarm}&animal=${encodedAnimal}`}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                + {t("farmer.panel.recordCalving")}
              </Link>
            </div>
            {calvingRecords.length === 0 ? (
              <EmptyState compact title={t("farmer.reproduction.calvingsEmpty")} />
            ) : (
              <div className="divide-y divide-line">
                {calvingRecords.map((calv) => (
                  <div key={calv.id} className="space-y-1 py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-ink">
                        {calv.calving_date
                          ? formatBusinessDate(calv.calving_date, locale)
                          : "—"}
                      </p>
                      {calv.outcome && (
                        <Badge tone="success">{farmerEnumLabel(t, "calvingOutcome", calv.outcome)}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      {calv.calf_gender ? farmerEnumLabel(t, "gender", calv.calf_gender) : ""}{" "}
                      {calv.calf_health_condition
                        ? `· ${calv.calf_health_condition}`
                        : ""}
                      {calv.calf
                        ? ` → ${calv.calf.animal_name || calv.calf.animal_code}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "finance" && (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-ink">
                {locale === "ne" ? "पशुको मासिक आम्दानी–खर्च र नाफा" : "Animal Financial Summary & Profitability"}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {locale === "ne"
                  ? "प्रत्यक्ष आम्दानी, बाँडिएको दूध आम्दानी, दाना खर्च र सञ्चालन खर्चको हिस्सा हेर्नुहोस्।"
                  : "View direct income, proportionally allocated milk income, feed consumption cost, and operating cost share."}
              </p>
            </div>
            <Link
              href={`/farmer/animals/${encodedAnimal}?view=finance`}
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              {locale === "ne" ? "पूरा वित्तीय विवरण खोल्नुहोस्" : "Open Full Animal Finance"}
            </Link>
          </div>
        </Card>
      )}

      {tab === "history" && (
        <Card className="space-y-3 p-5">
          <h3 className="text-base font-bold text-ink">
            {locale === "ne" ? "पशु जीवनचक्र र अभिलेख इतिहास" : "Animal Lifecycle & Activity History"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-muted">{locale === "ne" ? "दर्ता मिति" : "Registration Date"}</p>
              <p className="mt-1 font-semibold text-ink">
                {animal.registration_date ? formatBusinessDate(animal.registration_date, locale) : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-muted">{locale === "ne" ? "हालको स्थिति" : "Current Status"}</p>
              <p className="mt-1 font-semibold text-ink capitalize">
                {animal.animal_status ?? "active"}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
