"use client";

import { startTransition, useCallback, type FormEvent } from "react";

/**
 * Dispatches a server action from a normal submit event.
 *
 * Native `action={...}` forms reset their fields after every action result,
 * including validation failures. Preventing the native submission keeps the
 * farmer's values in place so they can correct only the invalid field.
 */
export function submitFarmerAction(
  event: FormEvent<HTMLFormElement>,
  action: (payload: FormData) => void,
) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  startTransition(() => action(formData));
}

/**
 * Loads fresh server data after a successful mutation.
 *
 * Next's client router cache can keep returning the previous RSC payload after
 * `router.refresh()` on this route, so navigate to the requested tab instead.
 * Existing filters are preserved.
 */
export function useRefreshAfterSave() {
  return useCallback((tab = "history") => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    window.location.reload();
  }, []);
}
