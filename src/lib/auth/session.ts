import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { callLaravel, LaravelError, toAuthUser, type LaravelUser } from "./backend";
import { SESSION_COOKIE_NAME } from "./constants";
import { hasPermission } from "./permissions";
import { loginPath } from "./redirects";
import { canAccessArea, type RoleArea } from "./roles";
import type { AuthUser, SessionLookup } from "./types";

/** Server-only access to the session token for authenticated data reads. */
export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * One `/auth/me` lookup per request. The cookie is HttpOnly, so this module is
 * only ever imported by Server Components and Route Handlers.
 */
export const getSession = cache(async (): Promise<SessionLookup> => {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!token) return { status: "anonymous" };

  try {
    const { data } = await callLaravel<LaravelUser>("/auth/me", { token });

    return { status: "authenticated", user: toAuthUser(data) };
  } catch (error) {
    if (error instanceof LaravelError) {
      if (error.status === 401) return { status: "expired" };
      if (error.status === 403) return { status: "forbidden" };
    }

    throw error;
  }
});

/** Redirect anonymous/expired sessions to login and suspended users to 403. */
export async function requireSession(path: string): Promise<AuthUser> {
  const result = await getSession();

  switch (result.status) {
    case "authenticated":
      return result.user;
    case "expired":
      redirect(loginPath(path, true));
    case "forbidden":
      redirect("/forbidden");
    case "anonymous":
      redirect(loginPath(path));
  }
}

/** Presentation-level role gate; Laravel still authorizes every data request. */
export async function requireRole(area: RoleArea, path: string): Promise<AuthUser> {
  const user = await requireSession(path);

  if (!canAccessArea(user.roles, area)) {
    redirect("/forbidden");
  }

  return user;
}

/**
 * Area role plus the specific Laravel permission a page needs. Used by the
 * staff workspace, where every role may enter the shell but not every page:
 * an area role alone would let a support officer open milk or visit records
 * they cannot change.
 */
export async function requirePermission(
  area: RoleArea,
  path: string,
  permission: string | readonly string[],
): Promise<AuthUser> {
  const user = await requireRole(area, path);

  if (!hasPermission(user.roles, user.permissions, permission)) {
    redirect("/forbidden");
  }

  return user;
}
