/**
 * Presentation-level permission checks.
 *
 * Laravel authorizes every request; this only decides which destinations a
 * signed-in user is shown and which pages redirect to /forbidden.
 */
export function hasPermission(
  roles: readonly string[],
  permissions: readonly string[],
  required: string | readonly string[],
): boolean {
  // Super administrators receive every permission through Laravel's gate; the
  // explicit fallback keeps navigation useful if the session omits the
  // expanded permission list.
  if (roles.includes("super_admin")) return true;

  if (Array.isArray(required)) {
    return required.some((item) => permissions.includes(item));
  }

  return permissions.includes(required as string);
}
