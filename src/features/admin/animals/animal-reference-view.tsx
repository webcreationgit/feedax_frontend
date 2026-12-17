"use client";

import { ArrowLeft, Check, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { RestronpStatusPill } from "@/features/admin/restronp-ui";
import type { AdminActionResult } from "@/features/admin/types";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import {
  createAnimalBreedAction,
  createAnimalTypeAction,
  updateAnimalBreedAction,
  updateAnimalTypeAction,
} from "./actions";
import type { AdminAnimalBreed, AdminAnimalType } from "./types";

export function AnimalReferenceView({
  types,
  breeds,
}: {
  types: AdminAnimalType[];
  breeds: AdminAnimalBreed[];
}) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [editingType, setEditingType] = useState<AdminAnimalType | null>(null);
  const [editingBreed, setEditingBreed] = useState<AdminAnimalBreed | null>(null);

  const [typeState, typeAction, typePending] = useActionState(
    async (prev: AdminActionResult<AdminAnimalType> | null, fd: FormData) => {
      const res = editingType
        ? await updateAnimalTypeAction(editingType.id, prev, fd)
        : await createAnimalTypeAction(prev, fd);
      if (res.success) {
        setEditingType(null);
        router.refresh();
      }
      return res;
    },
    null,
  );

  const [breedState, breedAction, breedPending] = useActionState(
    async (prev: AdminActionResult<AdminAnimalBreed> | null, fd: FormData) => {
      const res = editingBreed
        ? await updateAnimalBreedAction(editingBreed.id, prev, fd)
        : await createAnimalBreedAction(prev, fd);
      if (res.success) {
        setEditingBreed(null);
        router.refresh();
      }
      return res;
    },
    null,
  );

  return (
    <div className="space-y-5 font-['Nunito',sans-serif]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/animals"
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
              Animal Types &amp; Breeds
            </h1>
            <p className="text-xs text-muted">
              Manage the reusable type and breed lists used by every animal record.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Animal Types</h2>
              <p className="text-xs text-muted">
                Add species such as sheep or poultry, then use them on any animal.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setEditingType(null)}
            >
              <Plus className="size-3.5" />
              New type
            </Button>
          </div>

          {typeState && (
            <Alert tone={typeState.success ? "success" : "danger"} className="mb-4">
              {typeState.message}
            </Alert>
          )}

          <form
            key={editingType?.id ?? "new-type"}
            action={typeAction}
            className="mb-5 grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
          >
            <FormField label="Name (Nepali)" htmlFor="type_name_ne" required>
              <Input
                id="type_name_ne"
                name="name_ne"
                required
                defaultValue={editingType?.name_ne ?? ""}
              />
            </FormField>
            <FormField label="Name (English)" htmlFor="type_name_en">
              <Input
                id="type_name_en"
                name="name_en"
                defaultValue={editingType?.name_en ?? ""}
              />
            </FormField>
            <FormField label="Code" htmlFor="type_code">
              {editingType ? (
                <Input id="type_code" value={editingType.code} disabled />
              ) : (
                <Input id="type_code" name="code" placeholder="Auto-generated if blank" />
              )}
            </FormField>
            <div className="flex items-end gap-3">
              <label className="inline-flex items-center gap-2 pb-2 text-xs text-ink">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={editingType?.is_active ?? true}
                />
                Active
              </label>
              <div className="ml-auto flex gap-2">
                {editingType && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingType(null)}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={typePending}>
                  <Check className="mr-1 size-3.5" />
                  {t("common.save")}
                </Button>
              </div>
            </div>
          </form>

          <div className="space-y-2">
            {types.length === 0 ? (
              <p className="text-sm text-muted">No animal types yet.</p>
            ) : (
              types.map((type) => (
                <div
                  key={type.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {locale === "ne" ? type.name_ne : type.display_name}
                    </p>
                    <p className="font-mono text-[11px] text-muted">
                      {type.code} · {type.animals_count ?? 0} animals ·{" "}
                      {type.breeds_count ?? 0} breeds
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RestronpStatusPill
                      label={type.is_active ? "Active" : "Inactive"}
                      tone={type.is_active ? "emerald" : "neutral"}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingType(type)}
                      aria-label={`Edit ${type.display_name}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-line bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Animal Breeds</h2>
              <p className="text-xs text-muted">
                Breeds are filtered by the selected type on the animal form.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setEditingBreed(null)}
            >
              <Plus className="size-3.5" />
              New breed
            </Button>
          </div>

          {breedState && (
            <Alert tone={breedState.success ? "success" : "danger"} className="mb-4">
              {breedState.message}
            </Alert>
          )}

          <form
            key={editingBreed?.id ?? "new-breed"}
            action={breedAction}
            className="mb-5 grid gap-3 rounded-control border border-line bg-canvas/40 p-4 sm:grid-cols-2"
          >
            <FormField label="Animal Type" htmlFor="breed_type" required>
              <Select
                id="breed_type"
                name="animal_type"
                required
                defaultValue={editingBreed?.animal_type ?? types[0]?.code ?? ""}
              >
                {types.map((type) => (
                  <option key={type.code} value={type.code}>
                    {locale === "ne" ? type.name_ne : type.display_name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Name (Nepali)" htmlFor="breed_name_ne" required>
              <Input
                id="breed_name_ne"
                name="name_ne"
                required
                defaultValue={editingBreed?.name_ne ?? ""}
              />
            </FormField>
            <FormField label="Name (English)" htmlFor="breed_name_en">
              <Input
                id="breed_name_en"
                name="name_en"
                defaultValue={editingBreed?.name_en ?? ""}
              />
            </FormField>
            <div className="flex items-end gap-3">
              <label className="inline-flex items-center gap-2 pb-2 text-xs text-ink">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={editingBreed?.is_active ?? true}
                />
                Active
              </label>
              <div className="ml-auto flex gap-2">
                {editingBreed && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingBreed(null)}
                  >
                    {t("common.cancel")}
                  </Button>
                )}
                <Button type="submit" size="sm" loading={breedPending}>
                  <Check className="mr-1 size-3.5" />
                  {t("common.save")}
                </Button>
              </div>
            </div>
          </form>

          <div className="space-y-2">
            {breeds.length === 0 ? (
              <p className="text-sm text-muted">No breeds yet.</p>
            ) : (
              breeds.map((breed) => (
                <div
                  key={breed.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {locale === "ne" ? breed.name_ne : breed.name_en || breed.name_ne}
                    </p>
                    <p className="text-[11px] text-muted">
                      {breed.animal_type_name ?? breed.animal_type} ·{" "}
                      {breed.animals_count ?? 0} animals
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RestronpStatusPill
                      label={breed.is_active ? "Active" : "Inactive"}
                      tone={breed.is_active ? "emerald" : "neutral"}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingBreed(breed)}
                      aria-label={`Edit ${breed.name_en || breed.name_ne}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
