export interface SystemPermission {
  name: string;
  module: string;
  description: string;
  guard: string;
}

export interface SystemRole {
  id: string;
  name: string;
  titleKey: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
  assignedUsersCount?: number;
}

export interface AccessControlStats {
  totalRoles: number;
  totalPermissions: number;
  totalUsers: number;
  roleDistribution: Record<string, number>;
  rolesWithoutUsers: number;
  permissionsCovered: number;
}
