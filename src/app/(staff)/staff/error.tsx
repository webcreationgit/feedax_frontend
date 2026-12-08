"use client";

import { RouteError } from "@/components/common/route-error";

export default function StaffError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <RouteError error={error} retry={retry} />;
}
