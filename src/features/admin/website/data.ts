import { cache } from "react";

import { loadAdminItem } from "@/features/admin/data";
import { env } from "@/lib/env";

import type { PublicWebsiteHome, WebsiteCard, WebsiteContent } from "./types";

export function loadWebsiteContent(): Promise<WebsiteContent | null> {
  return loadAdminItem<WebsiteContent>("/website");
}

const publicBase = (process.env.LARAVEL_API_URL || env.apiUrl).replace(/\/+$/, "");

async function fetchPublic<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${publicBase}${path}`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
    });

    if (!response.ok) return null;

    const json = (await response.json()) as { data?: T };

    return json.data ?? null;
  } catch {
    return null;
  }
}

export const loadPublicWebsiteHome = cache(
  (): Promise<PublicWebsiteHome | null> => fetchPublic<PublicWebsiteHome>("/public/website/home"),
);

export const loadPublicWebsiteCard = cache(
  (slug: string): Promise<WebsiteCard | null> =>
    fetchPublic<WebsiteCard>(`/public/website/cards/${encodeURIComponent(slug)}`),
);
