import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Deterministic fixtures for the Playwright loading/error boundary tests.
 * They are development-only and must never be reachable in production.
 */
export default function BoundaryProbeLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();

  return children;
}
