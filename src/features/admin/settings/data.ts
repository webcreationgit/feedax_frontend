import { connection } from "next/server";
import { cache } from "react";

import { loadAdminItem } from "@/features/admin/data";
import { env } from "@/lib/env";

import type { DisplayRuntimeSettings, SystemSettingsPayload } from "./types";

export interface PublicRuntimeSettings {
  platform_name: string;
  has_company_logo: boolean;
  farmer_require_mobile_verification: boolean;
  default_language: "ne" | "en";
}

export async function loadPublicSettings(): Promise<PublicRuntimeSettings> {
  const baseUrl = (process.env.LARAVEL_API_URL || env.apiUrl).replace(/\/+$/, "");

  try {
    const response = await fetch(`${baseUrl}/public/settings`, {
      next: { revalidate: 60, tags: ["public-runtime-settings"] },
      headers: { Accept: "application/json" },
    });

    if (response.ok) {
      const json = (await response.json()) as { data?: Partial<PublicRuntimeSettings> };
      const data = json.data;
      if (data) {
        return {
          platform_name:
            typeof data.platform_name === "string"
              ? data.platform_name
              : "FEEDAX – MERO KISAN",
          has_company_logo: Boolean(data.has_company_logo),
          farmer_require_mobile_verification: Boolean(
            data.farmer_require_mobile_verification,
          ),
          default_language: data.default_language === "en" ? "en" : "ne",
        };
      }
    }
  } catch {
    // Fall back safely so unauthenticated auth pages always render.
  }

  return {
    platform_name: "FEEDAX – MERO KISAN",
    has_company_logo: false,
    farmer_require_mobile_verification: false,
    default_language: "ne",
  };
}

export function loadSystemSettings(): Promise<SystemSettingsPayload | null> {
  return loadAdminItem<SystemSettingsPayload>("/settings");
}

/*
 * Display settings are global runtime config (currency, timezone, formats), yet
 * the admin shell reads them on every page render — one backend round trip per
 * navigation. A short in-process memo removes that call for most requests
 * while a settings change still shows up within a minute.
 */
const DISPLAY_TTL_MS = 60_000;

let displayMemo: { at: number; value: DisplayRuntimeSettings } | null = null;

export const loadDisplaySettings = cache(async (): Promise<DisplayRuntimeSettings | null> => {
  await connection();
  if (displayMemo !== null && Date.now() - displayMemo.at < DISPLAY_TTL_MS) {
    return displayMemo.value;
  }

  const value = await loadAdminItem<DisplayRuntimeSettings>("/settings/display");

  // Never memoise a failure: the shell would keep rendering without the real
  // settings until the entry ages out.
  if (value !== null) {
    displayMemo = { at: Date.now(), value };
  }

  return value;
});
