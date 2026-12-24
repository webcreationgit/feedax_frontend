const COOKIE = "feedax_admin_country";

export function readAdminCountryCookie(): "NP" | "IN" | "ALL" {
  if (typeof document === "undefined") return "ALL";
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${COOKIE}=`));
  const value = match?.split("=")[1]?.toUpperCase();
  if (value === "NP" || value === "IN") return value;
  return "ALL";
}

export function currencyForAdminCountry(country = readAdminCountryCookie()): string {
  if (country === "IN") return "INR";
  return "NPR";
}
