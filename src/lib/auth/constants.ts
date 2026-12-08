/** HttpOnly cookie that carries the Laravel Sanctum bearer token. */
export const SESSION_COOKIE_NAME = "feedax_session";

/**
 * Laravel's Sanctum expiration defaults to 43200 minutes (12 hours) in
 * `backend/config/sanctum.php`. Keep this cookie lifetime in step with it.
 */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

/** Device name sent to Laravel so token names are identifiable in audits. */
export const AUTH_DEVICE_NAME = "feedax-web";
