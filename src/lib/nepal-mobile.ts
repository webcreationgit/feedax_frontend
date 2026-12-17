const LOCAL_NEPAL_MOBILE = /^(9[6-9]\d{8})$/;
const E164_NEPAL_MOBILE = /^\+977(9[6-9]\d{8})$/;
const PREFIX_977_MOBILE = /^977(9[6-9]\d{8})$/;
const ZERO_PREFIX_MOBILE = /^0(9[6-9]\d{8})$/;

/**
 * Normalizes a Nepal mobile number into Laravel's E.164 format (+97798XXXXXXXX).
 * Users can type 10 digits (e.g. 9800000001) without entering +977.
 */
export function normalizeNepalMobile(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s-]+/g, "");

  if (LOCAL_NEPAL_MOBILE.test(cleaned)) {
    return `+977${cleaned}`;
  }

  const zeroMatch = ZERO_PREFIX_MOBILE.exec(cleaned);
  if (zeroMatch) {
    return `+977${zeroMatch[1]}`;
  }

  const prefixMatch = PREFIX_977_MOBILE.exec(cleaned);
  if (prefixMatch) {
    return `+977${prefixMatch[1]}`;
  }

  if (E164_NEPAL_MOBILE.test(cleaned)) {
    return cleaned;
  }

  return null;
}

/** Strips the +977 country prefix for cleaner display inside local inputs. */
export function stripNepalPrefix(mobile: string | null | undefined): string {
  if (!mobile) return "";
  return mobile.replace(/^\+977/, "");
}
