"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { AdminActionResult, AdminFarmRow } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { createAnimalAction, updateAnimalAction } from "./actions";
import type { AdminAnimalBreed, AdminAnimalDetail, AdminAnimalType } from "./types";

const genders = ["female", "male", "unknown"] as const;
const lactationStatuses = ["lactating", "dry", "heifer", "calf", "unknown"] as const;
const acquisitionTypes = ["born", "purchased", "transferred"] as const;

export function AnimalForm({
  mode,
  animal,
  breeds,
  types = [],
  farms = [],
  defaultFarmCode = "",
}: {
  mode: "create" | "edit";
  animal?: AdminAnimalDetail;
  breeds: AdminAnimalBreed[];
  types?: AdminAnimalType[];
  farms?: AdminFarmRow[];
  defaultFarmCode?: string;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();
  const [animalType, setAnimalType] = useState(animal?.animal_type ?? "cow");

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminAnimalDetail> | null,
    FormData
  >(async (prev, fd) => {
    const res =
      mode === "edit" && animal
        ? await updateAnimalAction(animal.animal_code, prev, fd)
        : await createAnimalAction(prev, fd);

    if (res.success) {
      toast.queueSuccess(res.message);
      startTransition(() => {
        router.push("/admin/animals");
      });
    } else {
      toast.error(res.message);
    }
    return res;
  }, null);

  const busy = isPending || isNavigating;

  const backHref =
    mode === "edit" && animal ? `/admin/animals/${animal.animal_code}` : "/admin/animals";

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className={cn(
            buttonStyles({ variant: "ghost", size: "icon" }),
            "size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink",
          )}
          aria-label={t("common.back")}
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {mode === "create"
              ? t("admin.animals.create")
              : `${t("admin.animals.edit")} · ${animal?.animal_code ?? ""}`}
          </h1>
          <p className="text-xs text-muted">{t("admin.animals.description")}</p>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      <form action={formAction}>
        <Card className="border border-line bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {mode === "create" && (
              <FormField
                label={t("admin.columns.farm")}
                htmlFor="farm_code"
                required
                error={state?.errors?.farm_code?.[0]}
              >
                {farms.length > 0 ? (
                  <Select
                    id="farm_code"
                    name="farm_code"
                    required
                    defaultValue={defaultFarmCode}
                  >
                    <option value="" disabled>
                      Select farm...
                    </option>
                    {farms.map((f) => (
                      <option key={f.farm_code} value={f.farm_code}>
                        {f.farm_name} ({f.farm_code}
                        {f.owner ? ` · ${f.owner.full_name}` : ""})
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id="farm_code"
                    name="farm_code"
                    required
                    defaultValue={defaultFarmCode}
                    placeholder="FRM-KAV-001"
                  />
                )}
              </FormField>
            )}

            <FormField
              label={t("admin.columns.name")}
              htmlFor="animal_name"
              error={state?.errors?.animal_name?.[0]}
            >
              <Input
                id="animal_name"
                name="animal_name"
                defaultValue={animal?.animal_name ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.columns.tagNumber")}
              htmlFor="ear_tag_number"
              error={state?.errors?.ear_tag_number?.[0]}
            >
              <Input
                id="ear_tag_number"
                name="ear_tag_number"
                defaultValue={animal?.ear_tag_number ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.columns.type")}
              htmlFor="animal_type"
              required
              error={state?.errors?.animal_type?.[0]}
            >
              <Select
                id="animal_type"
                name="animal_type"
                value={animalType}
                onChange={(event) => setAnimalType(event.target.value)}
              >
                {types.map((type) => (
                  <option
                    key={type.code}
                    value={type.code}
                    disabled={!type.is_active && type.code !== animalType}
                  >
                    {locale === "ne" ? type.name_ne : type.display_name}
                    {!type.is_active ? " (inactive)" : ""}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.breed")}
              htmlFor="breed_id"
              error={state?.errors?.breed_id?.[0]}
            >
              <Select
                id="breed_id"
                name="breed_id"
                defaultValue={animal?.breed?.id ? String(animal.breed.id) : ""}
              >
                <option value="">{t("admin.value.notSet")}</option>
                {breeds
                  .filter((b) => b.animal_type === animalType)
                  .map((b) => (
                    <option
                      key={b.id}
                      value={b.id}
                      disabled={
                        !b.is_active && String(b.id) !== String(animal?.breed?.id)
                      }
                    >
                      {locale === "ne" ? b.name_ne : b.name_en}
                      {!b.is_active ? " (inactive)" : ""}
                    </option>
                  ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.gender")}
              htmlFor="gender"
              error={state?.errors?.gender?.[0]}
            >
              <Select id="gender" name="gender" defaultValue={animal?.gender ?? "female"}>
                {genders.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.lactation")}
              htmlFor="lactation_status"
              error={state?.errors?.lactation_status?.[0]}
            >
              <Select
                id="lactation_status"
                name="lactation_status"
                defaultValue={animal?.lactation_status ?? ""}
              >
                <option value="">{t("admin.value.notSet")}</option>
                {lactationStatuses.map((ls) => (
                  <option key={ls} value={ls}>
                    {ls.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label={t("admin.columns.dateOfBirth")}
              htmlFor="date_of_birth"
              error={state?.errors?.date_of_birth?.[0]}
            >
              <Input
                id="date_of_birth"
                name="date_of_birth"
                type="date"
                defaultValue={animal?.date_of_birth ?? ""}
              />
            </FormField>

            <FormField
              label={t("admin.columns.age")}
              htmlFor="approximate_age_months"
              error={state?.errors?.approximate_age_months?.[0]}
            >
              <Input
                id="approximate_age_months"
                name="approximate_age_months"
                type="number"
                min={0}
                defaultValue={animal?.approximate_age_months ?? ""}
              />
            </FormField>

            <FormField
              label="Dam Animal Code"
              htmlFor="dam_animal_code"
              error={state?.errors?.dam_animal_code?.[0]}
            >
              <Input
                id="dam_animal_code"
                name="dam_animal_code"
                defaultValue={animal?.dam?.animal_code ?? ""}
                placeholder="ANM-2026-ABC123"
              />
            </FormField>

            <FormField
              label="Acquisition Type"
              htmlFor="acquisition_type"
              error={state?.errors?.acquisition_type?.[0]}
            >
              <Select
                id="acquisition_type"
                name="acquisition_type"
                defaultValue={animal?.acquisition_type ?? ""}
              >
                <option value="">{t("admin.value.notSet")}</option>
                {acquisitionTypes.map((at) => (
                  <option key={at} value={at}>
                    {at}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Acquisition Date"
              htmlFor="acquisition_date"
              error={state?.errors?.acquisition_date?.[0]}
            >
              <Input
                id="acquisition_date"
                name="acquisition_date"
                type="date"
                defaultValue={animal?.acquisition_date ?? ""}
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                label={t("admin.columns.notes")}
                htmlFor="notes"
                error={state?.errors?.notes?.[0]}
              >
                <Textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  defaultValue={animal?.notes ?? ""}
                />
              </FormField>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
            <Link
              href={backHref}
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              {t("common.cancel")}
            </Link>
            <Button
              type="submit"
              loading={busy}
              className="bg-brand-600 text-white hover:bg-brand-700"
            >
              <Check className="mr-1.5 size-4" />
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
