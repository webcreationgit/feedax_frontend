export type ShellRole = "workspace" | "admin" | "staff" | "farmer";
export type RoleArea = Exclude<ShellRole, "workspace">;

/**
 * Presentation-only role groups. Laravel still authorizes every request; these
 * sets decide which shell a signed-in user may open.
 */
export const ADMIN_AREA_ROLES = [
  "super_admin",
  "admin",
  "manager",
  "data_analyst",
  "veterinarian",
] as const;

export const STAFF_AREA_ROLES = [
  "super_admin",
  "admin",
  "manager",
  "supervisor",
  "field_officer",
  "technical_officer",
  "support_staff",
] as const;

export const FARMER_AREA_ROLES = ["super_admin", "farmer"] as const;

export function normalizeRoles(values: readonly unknown[] | undefined): string[] {
  if (!Array.isArray(values)) return [];

  return Array.from(
    new Set(
      values
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

export function hasAnyRole(
  roles: readonly string[],
  allowed: readonly string[],
): boolean {
  return roles.some((role) => allowed.includes(role));
}

export function isAdministrativeRole(roles: readonly string[]): boolean {
  return hasAnyRole(roles, ["super_admin", "admin"]);
}

export function canAccessArea(roles: readonly string[], area: RoleArea): boolean {
  switch (area) {
    case "admin":
      return hasAnyRole(roles, ADMIN_AREA_ROLES);
    case "staff":
      return hasAnyRole(roles, STAFF_AREA_ROLES);
    case "farmer":
      return hasAnyRole(roles, FARMER_AREA_ROLES);
  }
}

/** The first workspace a signed-in user should land on. */
export function getHomePath(roles: readonly string[]): string {
  if (
    roles.includes("veterinarian") &&
    !hasAnyRole(roles, ["super_admin", "admin", "manager", "data_analyst"])
  ) {
    return "/admin/appointments";
  }
  if (hasAnyRole(roles, ADMIN_AREA_ROLES)) return "/admin";
  if (hasAnyRole(roles, STAFF_AREA_ROLES)) return "/staff";
  if (roles.includes("farmer")) return "/farmer";

  return "/";
}

export function getShellRole(roles: readonly string[]): ShellRole {
  if (hasAnyRole(roles, ADMIN_AREA_ROLES)) return "admin";
  if (hasAnyRole(roles, STAFF_AREA_ROLES)) return "staff";
  if (roles.includes("farmer")) return "farmer";

  return "workspace";
}

/** Restrict post-login redirects to known protected areas the user can open. */
export function canAccessPath(path: string, roles: readonly string[]): boolean {
  const pathname = path.split(/[?#]/)[0] ?? "";

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return canAccessArea(roles, "admin");
  }

  if (pathname === "/staff" || pathname.startsWith("/staff/")) {
    return canAccessArea(roles, "staff");
  }

  if (pathname === "/farmer" || pathname.startsWith("/farmer/")) {
    return canAccessArea(roles, "farmer");
  }

  return false;
}
