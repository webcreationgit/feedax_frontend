import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { RegistrationStatus } from "./types";

/** Read the signed-in account's farmer registration state from Laravel. */
export async function loadRegistrationStatus(): Promise<RegistrationStatus | null> {
  const token = await getSessionToken();

  if (!token) return null;

  try {
    const { data } = await callLaravel<RegistrationStatus | null>(
      "/auth/registration-status",
      { token },
    );

    return data;
  } catch {
    return null;
  }
}
