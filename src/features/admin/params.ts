export type AdminSearchParams = Record<string, string | string[] | undefined>;

export function readParam(
  value: string | string[] | undefined | null,
  maxLength = 100,
): string {
  const raw = Array.isArray(value) ? value[0] : value;

  return raw?.trim().slice(0, maxLength) ?? "";
}

export function readEnumParam<T extends string>(
  value: string | string[] | undefined | null,
  allowed: readonly T[],
): T | "" {
  const raw = readParam(value, 50);

  return allowed.includes(raw as T) ? (raw as T) : "";
}

export function readPage(value: string | string[] | undefined | null): number {
  const page = Number.parseInt(readParam(value, 20), 10);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Removes empty values before they appear in pagination links. */
export function compactQuery(
  values: Record<string, string | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  );
}
