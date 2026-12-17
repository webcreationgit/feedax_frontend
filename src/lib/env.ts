/**
 * Central place for every public environment variable used by the frontend.
 * Only `NEXT_PUBLIC_*` values may be read here: anything else would leak into
 * the browser bundle.
 */
const readPublicEnv = (key: string, fallback: string): string => {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : fallback;
};

export const env = {
  appName: readPublicEnv("NEXT_PUBLIC_APP_NAME", "FEEDAX MERO KISAN"),
  apiUrl: readPublicEnv("NEXT_PUBLIC_API_URL", "http://127.0.0.1:8123/api/v1").replace(
    /\/+$/,
    "",
  ),
} as const;
