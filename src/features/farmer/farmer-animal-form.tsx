"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition, type FormEvent } from "react";

import { PhotoUploadControl } from "@/components/common/photo-upload";
import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileUpload } from "@/components/ui/file-upload";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { createAnimalAction, updateAnimalAction } from "@/features/admin/animals/actions";
import type {
  AdminAnimalBreed,
  AdminAnimalDetail,
  AdminAnimalType,
} from "@/features/admin/animals/types";
import type { AdminActionResult, AdminFarmRow } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";

const genders = ["female", "male", "unknown"] as const;

export function FarmerAnimalForm({
  mode,
  animal,
  breeds,
  types,
  farms = [],
  defaultFarmCode = "",
}: {
  mode: "create" | "edit";
  animal?: AdminAnimalDetail;
  breeds: AdminAnimalBreed[];
  types: AdminAnimalType[];
  farms?: AdminFarmRow[];
  defaultFarmCode?: string;
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const [isNavigating, startTransition] = useTransition();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [animalType, setAnimalType] = useState(animal?.animal_type ?? "cow");
  const [ageError, setAgeError] = useState(false);

  const [state, formAction, isPending] = useActionState<
    AdminActionResult<AdminAnimalDetail> | null,
    FormData
  >(async (prev, formData) => {
    const photo = mode === "create" ? (photoFile ?? undefined) : undefined;
    const result =
      mode === "edit" && animal
        ? await updateAnimalAction(animal.animal_code, prev, formData)
        : await createAnimalAction(prev, formData);

    if (!result.success) {
      toast.error(result.message);
      return result;
    }

    const code = result.data?.animal_code ?? animal?.animal_code;

    if (photo && code) {
      const upload = new FormData();
      upload.append("photo", photo);
      const res = await fetch(`/api/photos/animals/${encodeURIComponent(code)}`, {
        method: "POST",
        body: upload,
      });
      if (!res.ok) toast.error(t("farmer.animals.photoFailed"));
    }

    toast.queueSuccess(result.message);
    startTransition(() => {
      router.push(
        code ? `/farmer/animals/${encodeURIComponent(code)}` : "/farmer/animals",
      );
    });
    return result;
  }, null);

  const busy = isPending || isNavigating;
  const backHref =
    mode === "edit" && animal
      ? `/farmer/animals/${encodeURIComponent(animal.animal_code)}`
      : "/farmer/animals";
  const availableBreeds = breeds.filter((breed) => breed.animal_type === animalType);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const hasDateOfBirth = String(formData.get("date_of_birth") ?? "").trim() !== "";
    const hasEstimatedAge =
      String(formData.get("approximate_age_months") ?? "").trim() !== "";

    if (!hasDateOfBirth && !hasEstimatedAge) {
      event.preventDefault();
      setAgeError(true);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label={t("common.back")}
          className={buttonStyles({
            variant: "ghost",
            size: "icon",
            className: "size-10",
          })}
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-ink">
            {mode === "create" ? t("farmer.animals.add") : t("farmer.animals.edit")}
          </h1>
          <p className="text-sm text-muted">{t("farmer.animals.formHint")}</p>
        </div>
      </div>

      {state && !state.success && (
        <Alert tone="danger" title={t("common.error")}>
          {state.message}
        </Alert>
      )}

      {ageError && (
        <Alert tone="danger" title={t("farmer.animals.ageRequired")} />
      )}

      <form action={formAction} onSubmit={handleSubmit}>
        <Card className="space-y-5">
          {mode === "edit" && animal ? (
            <PhotoUploadControl
              entity="animals"
              code={animal.animal_code}
              hasPhoto={animal.has_photo}
              alt={animal.animal_name || animal.animal_code}
              uploadLabel={t("farmer.animals.changePhoto")}
            />
          ) : (
            <FormField label={t("farmer.animals.photo")} htmlFor="animal_photo">
              <FileUpload
                id="animal_photo"
                accept="image/jpeg,image/png,image/webp"
                maxSizeMB={5}
                label={locale === "ne" ? "तस्वीर यहाँ तान्नुहोस्" : "Drop your photo here"}
                hint={locale === "ne" ? "PNG, JPG वा WebP (अधिकतम ५ MB)" : "PNG, JPG or WebP (max 5 MB)"}
                buttonLabel={locale === "ne" ? "तस्वीर छान्नुहोस्" : "Select photo"}
                removeLabel={locale === "ne" ? "तस्वीर हटाउनुहोस्" : "Remove photo"}
                onFileChange={setPhotoFile}
              />
            </FormField>
          )}

          {mode === "create" && farms.length === 1 ? (
            <input type="hidden" name="farm_code" value={farms[0].farm_code} />
          ) : (
            <FormField
              label={t("farmer.panel.selectFarm")}
              htmlFor="farm_code"
              required={mode === "create"}
              error={state?.errors?.farm_code?.[0]}
            >
              {mode === "edit" && animal ? (
                <>
                  <Input
                    id="farm_code"
                    value={
                      animal.farm
                        ? `${animal.farm.farm_name} (${animal.farm.farm_code})`
                        : t("admin.value.notSet")
                    }
                    readOnly
                    disabled
                  />
                  <p className="mt-1 text-xs text-muted">
                    {t("farmer.animals.farmLocked")}
                  </p>
                </>
              ) : farms.length > 0 ? (
                <Select
                  id="farm_code"
                  name="farm_code"
                  required
                  defaultValue={defaultFarmCode || farms[0]?.farm_code || ""}
                >
                  <option value="" disabled>
                    {t("farmer.panel.selectFarm")}
                  </option>
                  {farms.map((farm) => (
                    <option key={farm.farm_code} value={farm.farm_code}>
                      {farm.farm_name}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id="farm_code"
                  name="farm_code"
                  required
                  defaultValue={defaultFarmCode}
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
              autoComplete="off"
              defaultValue={animal?.animal_name ?? ""}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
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
                  <option key={type.code} value={type.code}>
                    {locale === "ne" ? type.name_ne : type.display_name}
                  </option>
                ))}
              </Select>
            </FormField>

            {animalType === "other" && (
              <FormField
                label={t("farmer.animals.otherType")}
                htmlFor="animal_type_other"
                required
                error={state?.errors?.animal_type_other?.[0]}
              >
                <Input
                  id="animal_type_other"
                  name="animal_type_other"
                  required
                  defaultValue={animal?.animal_type_other ?? ""}
                />
              </FormField>
            )}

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
                {availableBreeds.map((breed) => (
                  <option key={breed.id} value={breed.id}>
                    {locale === "ne" ? breed.name_ne : breed.name_en}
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
                {genders.map((gender) => (
                  <option key={gender} value={gender}>
                    {t(
                      gender === "female"
                        ? "farmer.animals.female"
                        : gender === "male"
                          ? "farmer.animals.male"
                          : "farmer.animals.unknown",
                    )}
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
                onChange={() => setAgeError(false)}
              />
            </FormField>

            <FormField
              label={t("farmer.animals.estimatedAge")}
              htmlFor="approximate_age_months"
              hint={t("farmer.animals.estimatedAgeHint")}
              error={state?.errors?.approximate_age_months?.[0]}
            >
              <Input
                id="approximate_age_months"
                name="approximate_age_months"
                type="number"
                min={0}
                inputMode="numeric"
                defaultValue={animal?.approximate_age_months ?? ""}
                onChange={() => setAgeError(false)}
              />
            </FormField>
          </div>

          <details className="rounded-lg border border-line bg-[#fafcfb] p-4">
            <summary className="cursor-pointer text-sm font-bold text-ink">
              {t("farmer.animals.moreDetails")}
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label={t("farmer.panel.earTag")}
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
                label={t("farmer.animals.acquisitionDate")}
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
                  label={t("farmer.panel.notes")}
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
          </details>

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Link
              href={backHref}
              className={buttonStyles({ variant: "secondary", size: "lg" })}
            >
              {t("common.cancel")}
            </Link>
            <Button type="submit" size="lg" loading={busy}>
              <Check aria-hidden="true" />
              {busy ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
