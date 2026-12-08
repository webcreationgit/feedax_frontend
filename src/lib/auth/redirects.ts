const INTERNAL_ORIGIN = "http://internal.invalid";

/**
 * Accept only same-origin relative paths. This blocks open redirects from a
 * crafted `?next=` value while preserving query strings and hashes.
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const candidate = value.trim();

  if (!candidate.startsWith("/") || candidate.startsWith("//")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(candidate)) return null;

  try {
    const url = new URL(candidate, INTERNAL_ORIGIN);

    if (url.origin !== INTERNAL_ORIGIN) return null;
    if (url.username || url.password) return null;

    const decodedPath = decodeURIComponent(url.pathname);
    const decodedTarget = decodeURIComponent(`${url.pathname}${url.search}${url.hash}`);

    if (!decodedPath.startsWith("/") || decodedPath.startsWith("//")) return null;
    if (/[\u0000-\u001f\u007f\\]/.test(decodedTarget)) return null;

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function loginPath(next?: string | null, expired = false): string {
  const params = new URLSearchParams();
  const safeNext = safeNextPath(next);

  if (safeNext) params.set("next", safeNext);
  if (expired) params.set("expired", "1");

  const query = params.toString();

  return query ? `/login?${query}` : "/login";
}
