# API Integration

**Backend authority:** `backend/docs/API_DOCUMENTATION.md`,
`backend/docs/AUTHENTICATION.md`.

## 1. Connection

| Item      | Value                                                          |
| --------- | -------------------------------------------------------------- |
| Base URL  | `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`) |
| Version   | v1                                                             |
| Auth      | Laravel Sanctum Bearer token on protected routes               |
| Transport | JSON over HTTPS in production                                  |
| Database  | MySQL, accessed only by Laravel                                |

Next.js never connects to MySQL and never bypasses the API.

## 2. Response contract

Success:

```json
{ "success": true, "message": "OK", "data": {}, "meta": {} }
```

`meta` is present only for paginated lists. Errors:

```json
{ "success": false, "message": "The given data was invalid.", "errors": {} }
```

| Status  | Client handling                                          |
| ------- | -------------------------------------------------------- |
| 401     | Clear session, redirect to login with return path        |
| 403     | Render forbidden/unauthorized state; never retry blindly |
| 404     | Render not-found state                                   |
| 409     | Show the conflict message from the API                   |
| 422     | Map `errors` to fields                                   |
| 429     | Show retry-after guidance; disable the action            |
| 500/503 | Generic error state with retry                           |

No raw stack trace, SQL, token or PII is logged or displayed.

## 3. Existing client (Phase 1)

`src/services/api-client.ts` is a browser-safe `fetch` wrapper that:

- unwraps `data`,
- throws one `ApiError`,
- defaults to `cache: "no-store"`,
- supports JSON and `FormData`.

It is suitable for public endpoints such as `/health`. It is **not** the authenticated
client: it has no token access and must not be used for private data.

## 4. Authentication server client and BFF (implemented)

| File                        | Responsibility                                                              |
| --------------------------- | --------------------------------------------------------------------------- |
| `src/lib/auth/backend.ts`   | Server-only Laravel fetch; forwards the session token and normalizes errors |
| `src/lib/auth/session.ts`   | `/auth/me` session lookup, `requireSession` and `requireRole` guards        |
| `src/lib/auth/handlers.ts`  | Login/OTP/2FA/logout orchestration and Laravel error mapping                |
| `src/lib/auth/bff.ts`       | Cookie handling, CSRF/origin validation and JSON error responses            |
| `src/lib/auth/client.ts`    | Browser CSRF bootstrap, auth POST helper and one CSRF retry                 |
| `src/lib/auth/roles.ts`     | Presentation role groups and role-to-landing mapping                        |
| `src/lib/auth/redirects.ts` | Safe `next` validation and role redirects                                   |
| `src/proxy.ts`              | Optimistic cookie-presence guard for app routes                             |

The browser calls only these Route Handlers:

| BFF route                      | Laravel endpoint(s)   | Purpose                            |
| ------------------------------ | --------------------- | ---------------------------------- |
| `GET /api/auth/csrf`           | none                  | Issue/read the double-submit token |
| `POST /api/auth/login`         | `/auth/login`         | Password step or 2FA challenge     |
| `POST /api/auth/otp/request`   | `/auth/otp/request`   | Request a login OTP                |
| `POST /api/auth/otp/verify`    | `/auth/otp/verify`    | Verify an OTP and start a session  |
| `POST /api/auth/2fa/challenge` | `/auth/2fa/challenge` | Complete a TOTP challenge          |
| `POST /api/auth/logout`        | `/auth/logout`        | Revoke the token and clear cookies |

- The Laravel token is held only in the `feedax_session` HttpOnly cookie and is never
  returned to the browser.
- Auth responses expose only the normalized user needed for presentation
  (`id`, `name`, `roles`, `permissions`, `preferredLanguage`, `twoFactorEnabled`) plus
  `redirectTo` or a short-lived 2FA `challengeToken`.
- Server requests default to `cache: "no-store"`; private responses are never shared-cached.
- `401` clears the session and redirects to login; `403` routes to `/forbidden`; field
  errors from `422` are mapped into the login form.
- No registration or password-reset route is exposed (backend M-4 remains open).

### Rate-limit caveat

Laravel throttles login/OTP attempts by `$request->ip()`. Because the BFF is the caller,
all users currently appear to come from the Next.js server's IP, so one user's attempts can
consume another user's budget. Before production, configure trusted proxies/forwarded
client IPs or add a per-account limiter on the Laravel side.

## 5. Endpoint ownership by phase

| Phase | Endpoints                                                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------- |
| 2     | `/auth/login`, `/auth/otp/request`, `/auth/otp/verify`, `/auth/me`, `/auth/logout`, `/auth/2fa/*`, `/auth/mobile/change-request*` |
| 3     | Dashboard reads composed from farmers/farms/animals/milk/feed/reports endpoints                                                   |
| 4     | `/farmers`, `/farmers/{code}`, addresses, assignments, membership, change requests                                                |
| 5     | `/farms`, farm access/ownership endpoints                                                                                         |
| 6     | staff profiles, assignments, `/visits`, `/followups`                                                                              |
| 7     | breeds, `/animals`, transfers, history, QR, groups, summaries                                                                     |
| 8     | animal health, vaccinations, reproduction, calving                                                                                |
| 9     | feed catalogue, patterns, records, summaries                                                                                      |
| 10    | farm and animal milk records, summaries and breakdowns                                                                            |
| 11    | consent, privacy requests, data quality, corrections, retention                                                                   |
| 12    | loyalty, benefits, recognition, feedback, support, notifications                                                                  |
| 13    | reports and CSV exports                                                                                                           |
| 14    | no new endpoints; review and hardening                                                                                            |

Endpoint names and permission requirements are not invented here; use the backend
documentation and confirm each contract when its phase starts.

### Phase 3 dashboard composition

| Role   | Reads                                                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Farmer | `/farmers`, `/farms?owner_farmer_code=…`, per-farm `/farms/{code}/animal-summary`, `/farms/{code}/milk-summary`, `/farms/{code}/feed-summary` |
| Staff  | `/farmers`, `/farm-visits`, `/followups`                                                                                                      |
| Admin  | `/reports/company`, `/reports/staff`, status-filtered list totals, `/data-quality-flags?status=open` and `/notifications` header reads        |

- All reads use the session token, `cache: "no-store"` and the Laravel response envelope.
- The dashboard supports seven- and thirty-day Nepal business-date windows; `from`/`to`
  are sent to the summary/report endpoints.
- Farmer data is scoped by Laravel ownership. The frontend accepts `/farmers` only when it
  returns exactly one row; it never selects an arbitrary profile for a multi-profile user.
- KPI platform totals come from paginated list `meta` totals; period registrations, milk
  and feed summaries come from `/reports/company`. Staff activity and quality flags still
  obey Laravel's server-side scope.
- Admin report/flag requests require TOTP enrollment. Before enrollment they fail safely and
  the dashboard shows unavailable values alongside the existing security notice.
- A failed read renders `unavailable`; only an API-reported zero renders as zero. Empty lists
  use an explicit empty state. The dashboard distinguishes empty reporting periods from
  unavailable reads.
- No dashboard endpoint, filter, aggregate or cache was invented.

### Admin workspace directories

| Page                  | Read                      | Filters sent                                  | Navigation permission |
| --------------------- | ------------------------- | --------------------------------------------- | --------------------- |
| `/admin/farmers`      | `GET /farmers`            | `q`, `membership_status`, `farmer_type`, page | `farmer.view`         |
| `/admin/farms`        | `GET /farms`              | `q`, `farm_status`, `farm_type`, page         | `farm.view`           |
| `/admin/staff`        | `GET /staff`              | `q`, `employment_status`, page                | `staff.view`          |
| `/admin/users`        | `GET /users`              | `q`, `status`, `role`, page                   | `user.view`           |
| `/admin/data-quality` | `GET /data-quality-flags` | `status` (default `open`), `severity`, page   | `data.quality.view`   |

- Each list requests 20 rows and reads pagination from Laravel's `meta`; page links keep
  only filters that passed the frontend enum/string checks.
- Search terms and filters are sent to Laravel, not applied to a client-side copy. The
  frontend does not widen staff/flag scope.
- The sidebar hides pages whose permission the account lacks; a direct visit is guarded
  before the data read. A 403/API failure renders access-denied or unavailable, never an
  empty list presented as real data.
- These pages are read-only. Create/edit/verify/review actions remain in their approved
  module phases and no mutation endpoint was added here.

## 6. Authentication contract notes

- Login returns `{ user, token }` or a 2FA challenge.
- The token is returned once; never persisted in `localStorage`.
- Admin roles require TOTP enrollment before other endpoints work; the BFF supports the
  returned challenge, but enrollment/recovery-code UI is deferred.
- Suspended/inactive accounts receive 403.
- OTP requests are rate-limited and never reveal whether an account exists.
- Password reset revokes all tokens; no reset UI is exposed yet.

## 7. Error and retry rules

- Do not retry 401, 403, 404 or 422 automatically.
- Retry 429 after `Retry-After`, once, with user-visible feedback.
- Retry network/5xx only with an explicit user action.
- Mutations must be idempotent or guarded against duplicate submission.
- Use server-side validation as authoritative; frontend checks are for usability only.

## 8. API change management

- Breaking changes require `/api/v2` on the backend.
- Additive fields do not require a new version but must be typed.
- Document any missing endpoint as a dependency; do not stub fake responses.
- Any frontend type change must be checked against `API_DOCUMENTATION.md`.
