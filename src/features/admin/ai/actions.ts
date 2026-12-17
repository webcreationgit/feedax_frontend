"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

/** Where each action returns to, so the operator sees the result in place. */
const KNOWLEDGE_PATH = "/admin/ai/knowledge";
const ESCALATIONS_PATH = "/admin/ai/escalations";
const LIMITS_PATH = "/admin/ai/limits";
const SETTINGS_PATH = "/admin/ai/settings";
const USAGE_PATH = "/admin/ai/usage";

function text(form: FormData, key: string): string {
  const value = form.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function optionalNumber(form: FormData, key: string): number | null {
  const raw = text(form, key);

  if (raw === "") return null;

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : null;
}

async function token(): Promise<string> {
  const session = await getSessionToken();

  if (!session) throw new Error("Sign in again to continue.");

  return session;
}

/**
 * Runs a mutation, then returns to `path`. `redirect` throws internally, so it
 * must stay outside the try/catch.
 */
async function run(path: string, mutate: () => Promise<unknown>): Promise<void> {
  try {
    await mutate();
  } catch {
    redirect(`${path}?action=failed`);
  }

  revalidatePath(path);
  redirect(`${path}?action=saved`);
}

export async function setArticleApproval(form: FormData): Promise<void> {
  const id = text(form, "id");
  const status = text(form, "approval_status");

  await run(KNOWLEDGE_PATH, async () => {
    await callLaravel(`/admin/ai/knowledge/${id}/approval`, {
      method: "PATCH",
      token: await token(),
      body: { approval_status: status },
    });
  });
}

export async function resolveEscalation(form: FormData): Promise<void> {
  const id = text(form, "id");

  await run(ESCALATIONS_PATH, async () => {
    await callLaravel(`/admin/ai/escalations/${id}`, {
      method: "PATCH",
      token: await token(),
      body: {
        status: text(form, "status") || "resolved",
        resolution_notes: text(form, "resolution_notes") || null,
      },
    });
  });
}

export async function saveLimit(form: FormData): Promise<void> {
  const id = text(form, "id");

  await run(LIMITS_PATH, async () => {
    await callLaravel(`/admin/ai/limits/${id}`, {
      method: "PATCH",
      token: await token(),
      body: {
        max_interactions: optionalNumber(form, "max_interactions"),
        max_cost: optionalNumber(form, "max_cost"),
        is_active: form.get("is_active") === "on",
      },
    });
  });
}

export async function activateAgent(form: FormData): Promise<void> {
  const id = text(form, "id");

  await run(SETTINGS_PATH, async () => {
    await callLaravel(`/admin/ai/agents/${id}/activate`, {
      method: "PATCH",
      token: await token(),
    });
  });
}

export async function createPricingRate(form: FormData): Promise<void> {
  await run(USAGE_PATH, async () => {
    await callLaravel("/admin/ai/pricing-rates", {
      method: "POST",
      token: await token(),
      body: {
        provider: text(form, "provider"),
        model_name: text(form, "model_name") || null,
        usage_type: text(form, "usage_type"),
        unit: text(form, "unit"),
        unit_price: optionalNumber(form, "unit_price"),
        currency: text(form, "currency") || "USD",
        effective_from: text(form, "effective_from"),
      },
    });
  });
}
