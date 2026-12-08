"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { getBrowserQueryClient } from "./query-client";

/**
 * App-wide TanStack Query provider. Mount once in the root layout so every
 * client component shares one cache — and so `resetBrowserQueryClient()` on
 * logout wipes everything in a single call.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getBrowserQueryClient()}>
      {children}
    </QueryClientProvider>
  );
}
