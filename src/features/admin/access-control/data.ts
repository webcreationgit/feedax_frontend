import { callLaravel } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

import type { AdminUserRow } from "../types";
import { CANONICAL_ROLES, SYSTEM_PERMISSIONS } from "./catalog";
import type { AccessControlStats, SystemRole } from "./types";

interface ApiRole {
  id: string;
  name: string;
  is_system: boolean;
  users_count: number;
  permissions: string[];
}

function fallbackRoles(): SystemRole[] {
  return CANONICAL_ROLES.map((role) => ({ ...role, assignedUsersCount: 0 }));
}

function toSystemRole(role: ApiRole): SystemRole {
  const canonical = CANONICAL_ROLES.find((entry) => entry.name === role.name);

  return {
    id: role.id,
    name: role.name,
    titleKey: canonical?.titleKey ?? `dashboard.role.${role.name}`,
    description: canonical?.description ?? "",
    isSystem: role.is_system,
    permissions: Array.isArray(role.permissions) ? role.permissions : [],
    assignedUsersCount: role.users_count ?? 0,
  };
}

export async function loadRoles(): Promise<SystemRole[]> {
  const token = await getSessionToken();

  if (!token) return fallbackRoles();

  try {
    const { data } = await callLaravel<ApiRole[]>("/roles", { token });

    if (!Array.isArray(data) || data.length === 0) return fallbackRoles();

    return data.map(toSystemRole);
  } catch {
    return fallbackRoles();
  }
}

export async function loadRolesWithStats(): Promise<SystemRole[]> {
  return loadRoles();
}

export async function loadRoleDetails(roleName: string): Promise<{
  role: SystemRole | null;
  assignedUsers: AdminUserRow[];
}> {
  const roles = await loadRoles();
  const matched = roles.find((role) => role.name === roleName || role.id === roleName) ?? null;

  if (!matched) return { role: null, assignedUsers: [] };

  const token = await getSessionToken();
  if (!token) return { role: matched, assignedUsers: [] };

  try {
    const { data } = await callLaravel<AdminUserRow[]>(
      `/users?role=${encodeURIComponent(matched.name)}&per_page=100`,
      { token },
    );

    return {
      role: matched,
      assignedUsers: Array.isArray(data) ? data : [],
    };
  } catch {
    return { role: matched, assignedUsers: [] };
  }
}

export async function loadAccessControlStats(): Promise<AccessControlStats> {
  const roles = await loadRoles();
  const distribution: Record<string, number> = {};
  let totalUsers = 0;
  let rolesWithoutUsers = 0;

  for (const role of roles) {
    const count = role.assignedUsersCount ?? 0;
    distribution[role.name] = count;
    totalUsers += count;
    if (count === 0) rolesWithoutUsers++;
  }

  return {
    totalRoles: roles.length,
    totalPermissions: SYSTEM_PERMISSIONS.length,
    totalUsers,
    roleDistribution: distribution,
    rolesWithoutUsers,
    permissionsCovered: SYSTEM_PERMISSIONS.length,
  };
}
