"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionResult } from "@/features/admin/types";
import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

export async function createFeedProductAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const brandRaw = String(formData.get("brand_id") ?? "").trim();
  const packSizeRaw = String(formData.get("pack_size") ?? "").trim();
  const packUnitRaw = String(formData.get("pack_unit_id") ?? "").trim();

  const body = {
    product_name: String(formData.get("product_name") ?? "").trim(),
    product_name_ne: String(formData.get("product_name_ne") ?? "").trim() || undefined,
    brand_id: brandRaw ? Number(brandRaw) : undefined,
    category_id: Number(formData.get("category_id")),
    standard_unit_id: Number(formData.get("standard_unit_id")),
    pack_size: packSizeRaw ? Number(packSizeRaw) : undefined,
    pack_unit_id: packSizeRaw
      ? Number(packUnitRaw || formData.get("standard_unit_id"))
      : undefined,
    description_en: String(formData.get("description_en") ?? "").trim() || undefined,
    description_ne: String(formData.get("description_ne") ?? "").trim() || undefined,
    is_active: formData.get("is_active") !== "0",
  };

  try {
    const { message } = await callLaravel("/feed-products", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Feed product created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create feed product." };
  }
}

export async function updateFeedProductAction(
  productId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const brandRaw = String(formData.get("brand_id") ?? "").trim();
  const packSizeRaw = String(formData.get("pack_size") ?? "").trim();
  const packUnitRaw = String(formData.get("pack_unit_id") ?? "").trim();

  const body = {
    product_name: String(formData.get("product_name") ?? "").trim(),
    product_name_ne: String(formData.get("product_name_ne") ?? "").trim() || null,
    brand_id: brandRaw ? Number(brandRaw) : null,
    category_id: Number(formData.get("category_id")),
    standard_unit_id: Number(formData.get("standard_unit_id")),
    pack_size: packSizeRaw ? Number(packSizeRaw) : null,
    pack_unit_id: packSizeRaw
      ? Number(packUnitRaw || formData.get("standard_unit_id"))
      : null,
    description_en: String(formData.get("description_en") ?? "").trim() || null,
    description_ne: String(formData.get("description_ne") ?? "").trim() || null,
    is_active: formData.get("is_active") === "1",
  };

  try {
    const { message } = await callLaravel(`/feed-products/${productId}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Feed product updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update feed product." };
  }
}

export async function createFeedCategoryAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body = {
    name_ne: String(formData.get("name_ne") ?? "").trim(),
    name_en: String(formData.get("name_en") ?? "").trim(),
    kind: String(formData.get("kind") ?? "").trim() || "concentrate",
    is_active: true,
  };

  try {
    const { message } = await callLaravel("/feed-categories", {
      method: "POST",
      token,
      body,
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Feed category created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create feed category." };
  }
}

export async function updateFeedCategoryAction(
  categoryId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body = {
    name_ne: String(formData.get("name_ne") ?? "").trim(),
    name_en: String(formData.get("name_en") ?? "").trim() || null,
    kind: String(formData.get("kind") ?? "").trim(),
    is_active: formData.get("is_active") === "1",
  };

  try {
    const { message } = await callLaravel(`/feed-categories/${categoryId}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Feed category updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update feed category." };
  }
}

export async function updateBrandAction(
  brandId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const body = {
    brand_name: String(formData.get("brand_name") ?? "").trim(),
    brand_type: String(formData.get("brand_type") ?? "").trim(),
    is_active: formData.get("is_active") === "1",
  };

  try {
    const { message } = await callLaravel(`/brands/${brandId}`, {
      method: "PATCH",
      token,
      body,
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Brand updated." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to update brand." };
  }
}

export async function createBrandAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel("/brands", {
      method: "POST",
      token,
      body: {
        brand_name: String(formData.get("brand_name") ?? "").trim(),
        brand_type: String(formData.get("brand_type") ?? "other"),
        is_active: true,
      },
    });
    revalidatePath("/admin/feed");
    return { success: true, message: message || "Brand created." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to create brand." };
  }
}

export async function createFeedRecordAction(
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const farmCode = String(formData.get("farm_code") ?? "").trim();
  if (!farmCode) return { success: false, message: "Please select a farm." };

  const scope = String(formData.get("feeding_scope") ?? "farm");
  const groupRaw = String(formData.get("animal_group_id") ?? "").trim();
  const productRaw = String(formData.get("feed_product_id") ?? "").trim();
  const categoryRaw = String(formData.get("category_id") ?? "").trim();
  const brandRaw = String(formData.get("brand_id") ?? "").trim();
  const feedsPerDayRaw = String(formData.get("feeds_per_day") ?? "").trim();
  const animalsCoveredRaw = String(formData.get("animals_covered") ?? "").trim();
  const endDateRaw = String(formData.get("end_date") ?? "").trim();
  const productIds = formData.getAll("record_product_id");
  const productQuantities = formData.getAll("record_product_quantity");
  const productUnits = formData.getAll("record_product_unit_id");
  const products = productIds.map((id, index) => ({
    feed_product_id: Number(id),
    quantity: Number(productQuantities[index]),
    measurement_unit_id: Number(productUnits[index]),
  }));
  const ingredientsRaw = String(formData.get("ingredients_list") ?? "").trim();
  const ingredients = ingredientsRaw
    ? ingredientsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((ingredient_name) => ({ ingredient_name }))
    : undefined;

  const body = {
    feeding_scope: scope,
    animal_code:
      scope === "animal"
        ? String(formData.get("animal_code") ?? "").trim() || undefined
        : undefined,
    animal_group_id: scope === "group" && groupRaw ? Number(groupRaw) : undefined,
    ...(products.length ? { products } : {
      feed_source: String(formData.get("feed_source") ?? "").trim() || undefined,
      feed_product_id: productRaw ? Number(productRaw) : undefined,
      feed_name: !productRaw ? String(formData.get("feed_name") ?? "").trim() || undefined : undefined,
      category_id: categoryRaw ? Number(categoryRaw) : undefined,
      brand_id: brandRaw ? Number(brandRaw) : undefined,
      quantity: Number(formData.get("quantity")),
      measurement_unit_id: Number(formData.get("measurement_unit_id")),
      ingredients,
    }),
    quantity_period: String(formData.get("quantity_period") ?? "per_day"),
    feeds_per_day: feedsPerDayRaw ? Number(feedsPerDayRaw) : undefined,
    animals_covered: animalsCoveredRaw ? Number(animalsCoveredRaw) : undefined,
    start_date: String(formData.get("start_date") ?? "").trim(),
    end_date: endDateRaw || undefined,
    change_reason: String(formData.get("change_reason") ?? "").trim() || undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/feed-records`,
      { method: "POST", token, body },
    );
    revalidatePath("/admin/feed");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/feed");
    revalidatePath("/staff/feed");
    return { success: true, message: message || "Feed usage recorded." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to log feed usage." };
  }
}

export async function updateFeedRecordAction(
  farmCode: string,
  recordId: number,
  _prevState: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  const text = (key: string): string | null => {
    const value = String(formData.get(key) ?? "").trim();
    return value === "" ? null : value;
  };
  const num = (key: string): number | null => {
    const value = String(formData.get(key) ?? "").trim();
    return value === "" ? null : Number(value);
  };

  const body = {
    feed_product_id: num("feed_product_id"),
    feed_name: text("feed_name"),
    category_id: num("category_id"),
    brand_id: num("brand_id"),
    quantity: Number(formData.get("quantity")),
    measurement_unit_id: Number(formData.get("measurement_unit_id")),
    quantity_period: String(formData.get("quantity_period") ?? "").trim(),
    feeds_per_day: num("feeds_per_day"),
    animals_covered: num("animals_covered"),
    start_date: String(formData.get("start_date") ?? "").trim(),
    end_date: text("end_date"),
    change_reason: text("change_reason"),
    notes: text("notes"),
  };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/feed-records/${recordId}`,
      { method: "PATCH", token, body },
    );
    revalidatePath("/admin/feed");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/feed");
    revalidatePath("/staff/feed");
    return { success: true, message: message || "Feed record corrected." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to correct feed record." };
  }
}

export async function endFeedRecordAction(
  farmCode: string,
  recordId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/feed-records/${recordId}/end`,
      {
        method: "POST",
        token,
        body: { end_date: new Date().toISOString().slice(0, 10) },
      },
    );
    revalidatePath("/admin/feed");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/feed");
    revalidatePath("/staff/feed");
    return { success: true, message: message || "Feeding schedule ended." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to end feed record." };
  }
}

export async function deleteFeedRecordAction(
  farmCode: string,
  recordId: number,
): Promise<AdminActionResult> {
  const token = await getSessionToken();
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const { message } = await callLaravel(
      `/farms/${encodeURIComponent(farmCode)}/feed-records/${recordId}`,
      { method: "DELETE", token },
    );
    revalidatePath("/admin/feed");
    revalidatePath(`/admin/farms/${farmCode}`);
    revalidatePath("/farmer");
    revalidatePath(`/farmer/farms/${farmCode}`);
    revalidatePath("/farmer/feed");
    revalidatePath("/staff/feed");
    return { success: true, message: message || "Feed record deleted." };
  } catch (error) {
    if (error instanceof LaravelError) {
      return { success: false, message: error.message, errors: error.errors };
    }
    return { success: false, message: "Failed to delete feed record." };
  }
}
