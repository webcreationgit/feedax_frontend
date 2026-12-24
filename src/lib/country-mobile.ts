/**
 * Normalize a local or E.164 mobile number using the selected country calling code.
 * Existing E.164 values are preserved so deactivated-country accounts can still sign in.
 */
export function normalizeCountryMobile(
  raw: string,
  callingCode = "+977",
): string | null {
  const cleaned = raw.trim().replace(/[\s\-()]+/g, "");
  if (!cleaned) return null;

  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  const calling = callingCode.replace(/^\+/, "");
  let national = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
  if (national.startsWith(calling)) national = national.slice(calling.length);
  national = national.replace(/^0+/, "");

  if (!/^[0-9]{8,12}$/.test(national)) {
    return null;
  }

  return `+${calling}${national}`;
}
