"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { postAuth } from "@/lib/auth/client";
import { resetBrowserQueryClient } from "@/lib/query/query-client";

interface UseLogoutResult {
  logout: () => Promise<void>;
  pending: boolean;
  failed: boolean;
}

/**
 * Shared sign-out behavior for the sidebar and the administrator profile menu.
 * The Laravel session stays in an HttpOnly cookie; only the Next route handler
 * is called from the browser.
 */
export function useLogout(): UseLogoutResult {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const logout = useCallback(async () => {
    if (pending) return;

    setPending(true);
    setFailed(false);

    try {
      await postAuth("/api/auth/logout", {});
      // Drop every cached query so the next user never sees this one’s rows.
      resetBrowserQueryClient();
      router.replace("/login");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }, [pending, router]);

  return { logout, pending, failed };
}
