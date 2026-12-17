/** Envelope returned by every successful Laravel API response. */
export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

/** Envelope returned when a request fails (validation errors use `errors`). */
export interface ApiErrorPayload {
  message: string;
  errors?: Record<string, string[]>;
}

/** Pagination metadata shared by all index endpoints. */
export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

/** Shape of a paginated collection returned by the API. */
export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}
