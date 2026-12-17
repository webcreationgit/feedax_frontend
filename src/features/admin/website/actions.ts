"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { WebsiteContent } from "./types";

const SECTION_FIELDS = [
  "eyebrow_en",
  "eyebrow_ne",
  "title_en",
  "title_ne",
  "body_en",
  "body_ne",
  "image_alt_en",
  "image_alt_ne",
  "cta_primary_label_en",
  "cta_primary_label_ne",
  "cta_primary_url",
  "cta_secondary_label_en",
  "cta_secondary_label_ne",
  "cta_secondary_url",
] as const;

const CARD_TEXT_FIELDS = [
  "section",
  "slug",
  "title_en",
  "title_ne",
  "excerpt_en",
  "excerpt_ne",
  "body_en",
  "body_ne",
  "image_alt_en",
  "image_alt_ne",
  "badge_en",
  "badge_ne",
] as const;

function failure<T = unknown>(error: unknown, fallback: string): AdminActionResult<T> {
  if (error instanceof LaravelError) {
    return { success: false, message: error.message, errors: error.errors };
  }

  return { success: false, message: fallback };
}

function revalidateWebsite(): void {
  revalidatePath("/admin/website");
  revalidatePath("/admin/website/cards");
  revalidatePath("/");
  revalidatePath("/features", "layout");
}

export async function saveWebsiteSectionAction(
  _prevState: AdminActionResult<WebsiteContent> | null,
  formData: FormData,
): Promise<AdminActionResult<WebsiteContent>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const key = String(formData.get("section_key") ?? "").trim();
  if (!key) return { success: false, message: "Section is missing." };

  const body: Record<string, unknown> = {};

  for (const field of SECTION_FIELDS) {
    if (!formData.has(field)) continue;
    const raw = String(formData.get(field) ?? "").trim();
    body[field] = raw === "" ? null : raw;
  }

  if (formData.has("is_enabled__present")) {
    body.is_enabled = formData.get("is_enabled") === "1";
  }

  try {
    const { data, message } = await callLaravel<WebsiteContent>(
      `/website/sections/${encodeURIComponent(key)}`,
      { method: "PUT", token, body },
    );
    revalidateWebsite();

    return { success: true, message: message || "Section saved.", data };
  } catch (error) {
    return failure<WebsiteContent>(error, "Could not save the section.");
  }
}

export async function saveWebsiteCardAction(
  _prevState: AdminActionResult<{ id?: number }> | null,
  formData: FormData,
): Promise<AdminActionResult<{ id?: number }>> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const cardId = String(formData.get("card_id") ?? "").trim();
  const body: Record<string, unknown> = {};

  for (const field of CARD_TEXT_FIELDS) {
    if (!formData.has(field)) continue;
    const raw = String(formData.get(field) ?? "").trim();
    body[field] = raw === "" ? null : raw;
  }

  const sortOrder = Number.parseInt(String(formData.get("sort_order") ?? "0"), 10);
  body.sort_order = Number.isFinite(sortOrder) ? Math.max(0, sortOrder) : 0;

  if (formData.has("is_published__present")) {
    body.is_published = formData.get("is_published") === "1";
  }

  try {
    if (cardId) {
      const { data, message } = await callLaravel<{ card: { id: number } }>(
        `/website/cards/${encodeURIComponent(cardId)}`,
        { method: "PATCH", token, body },
      );
      revalidateWebsite();
      return { success: true, message: message || "Card saved.", data: { id: data.card?.id } };
    }

    const { data, message } = await callLaravel<{ card: { id: number } }>("/website/cards", {
      method: "POST",
      token,
      body,
    });
    revalidateWebsite();

    return { success: true, message: message || "Card created.", data: { id: data.card?.id } };
  } catch (error) {
    return failure<{ id?: number }>(error, "Could not save the card.");
  }
}

export async function deleteWebsiteCardAction(formData: FormData): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;

  const cardId = String(formData.get("card_id") ?? "").trim();
  if (!/^\d+$/.test(cardId)) return;

  try {
    await callLaravel(`/website/cards/${encodeURIComponent(cardId)}`, {
      method: "DELETE",
      token,
    });
    revalidateWebsite();
  } catch {
    // The list refreshes from the server; a failed delete keeps the row.
  }
}
