# Phase 2 Completion Report — Authentication and User Access

**Date:** 2026-11-30
**Status:** Complete — awaiting approval
**Scope:** HttpOnly-cookie BFF, login/OTP/2FA flow, session handling, role guards

## 1. Summary

Phase 2 connects the frontend to Laravel's existing authentication API without exposing a
Bearer token to the browser. The browser receives only an HttpOnly session cookie and a
readable CSRF cookie. Route Handlers perform authentication, logout and token revocation;
Server Components validate the session and role before rendering private shells.

No backend contract was invented. Registration, password reset and 2FA enrollment UI were
left out because they are outside the approved Phase 2 scope or blocked by backend decision
M-4.

## 2. Delivered

### 2.1 Authentication core

- `src/lib/auth/types.ts` — normalized user/session and BFF response types.
- `src/lib/auth/constants.ts` — cookie names, lifetime and safe defaults.
- `src/lib/auth/roles.ts` — role groups, landing routes and presentation roles.
- `src/lib/auth/redirects.ts` — safe `next` validation and role redirects.
- `src/lib/auth/csrf.ts` — CSRF token generation/comparison helpers.
- `src/lib/auth/backend.ts` — server-only Laravel client with Bearer forwarding and error
  normalization.
- `src/lib/auth/bff.ts` — cookie reads/writes, Origin/`Sec-Fetch-Site` checks and JSON
  error responses.
- `src/lib/auth/session.ts` — cached `/auth/me` lookup, `requireSession` and `requireRole`.
- `src/lib/auth/client.ts` — browser CSRF bootstrap, auth POST helper and one retry after
  token rotation.
- `src/lib/auth/handlers.ts` — login, OTP request/verify, 2FA challenge and logout logic.

### 2.2 BFF Route Handlers

| Route                          | Behavior                                                         |
| ------------------------------ | ---------------------------------------------------------------- |
| `GET /api/auth/csrf`           | Issues/reads `feedax_csrf` and returns the token                 |
| `POST /api/auth/login`         | Password login or 2FA challenge; sets the session on success     |
| `POST /api/auth/otp/request`   | Requests a login OTP; generic response, no account enumeration   |
| `POST /api/auth/otp/verify`    | Verifies an OTP and starts the session                           |
| `POST /api/auth/2fa/challenge` | Completes TOTP login using the short-lived challenge token       |
| `POST /api/auth/logout`        | Revokes the Laravel token, clears cookies and returns signed-out |

All mutations require the double-submit CSRF header and an allowed same-origin request.

### 2.3 Login UI

`/login` is a server wrapper plus a client form supporting:

- mobile/password login;
- OTP request and verification, with resend cooldown;
- TOTP challenge after the first factor;
- field-level and form-level errors, including rate-limit guidance;
- safe `next` handling and expired-session messaging;
- automatic redirect away from login when already authenticated.

The page is noindex and uses `instant = false` so the server can resolve the redirect before
rendering.

### 2.4 Guards and navigation

- All four app layouts are async server components that call `requireSession` or
  `requireRole`.
- Missing/expired sessions clear the cookie and redirect to `/login?next=…`; role mismatches
  redirect to `/forbidden`.
- `/unauthorized` and `/forbidden` explain the two failure modes.
- `src/proxy.ts` performs an optimistic cookie-presence check for `/dashboard`, `/admin`,
  `/staff` and `/farmer`, returning a real 307 when no session cookie exists.
- `DashboardShell` now receives the real user, shows the actual name/role, filters workspace
  links by role and includes a logout control.
- `/admin` shows a security warning when the administrator has not enrolled in 2FA.
- All guarded layouts and auth pages are `noindex, nofollow`.

## 3. Security properties

- Token storage: `feedax_session` only; `HttpOnly`, `Path=/`, `SameSite=Lax`, 12-hour
  `Max-Age`, `Secure` outside local development.
- The token is never placed in localStorage/sessionStorage, client props, HTML or logs.
- `feedax_csrf` is intentionally readable by JavaScript; every auth mutation must echo it
  in `x-csrf-token`.
- Origin or `Sec-Fetch-Site: same-origin` is required on auth mutations.
- CSRF tokens rotate after successful authentication; the client discards its cached token
  after each success.
- Logout revokes the Laravel token before clearing cookies; the cookie alone is not treated
  as proof of a valid session.
- Redirect targets are restricted to internal relative paths.
- Laravel remains the authorization boundary; frontend role checks are defense in depth.

## 4. Local live verification

The frontend dev server ran on `http://localhost:3000`; Laravel ran on
`http://127.0.0.1:8123` against the local MySQL 8.4 instance on port 3310. The database was
migrated and reference seeds were applied.

| Check                 | Result                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------- |
| Password login        | 200; HttpOnly session + CSRF cookies; `redirectTo: /farmer`; farmer page 200                |
| OTP request           | 200 `{status:"sent"}`; code written to the development SMS log                              |
| OTP verify            | 200 authenticated farmer session; farmer page 200                                           |
| 2FA challenge         | 200 `two_factor_required`, then TOTP challenge 200; admin page 200 with real admin identity |
| Cross-role denial     | Farmer cookie on `/admin` and admin cookie on `/farmer` both redirected to `/forbidden`     |
| Logout                | 200 `{status:"signed_out"}`; subsequent `/farmer` = 307 to `/login?next=%2Ffarmer`          |
| Missing-session guard | `/admin`, `/staff`, `/farmer`, `/dashboard` = 307 to `/login?next=…`                        |
| CSRF rejection        | Login without `x-csrf-token` = 403 with the safe verification error                         |
| Cleanup               | Temporary farmer/admin users and tokens deleted; zero users left in the local database      |

The live checks used temporary accounts only. No test credentials or fake production data
remain in the repository or database. Reference roles and regions from the approved seeders
remain.

### Automated checks

| Check                  | Result                                                              |
| ---------------------- | ------------------------------------------------------------------- |
| `npm test`             | 9 files, 35 tests passed                                            |
| `npx tsc --noEmit`     | Passed                                                              |
| `npm run lint`         | Passed                                                              |
| `npm run format:check` | Passed                                                              |
| `npm run build`        | Passed; auth API routes dynamic, guarded routes per request         |
| `npm run test:e2e`     | 5 Playwright tests passed (public navigation, boundaries, language) |

## 5. Known limitations and follow-ups

1. **No 2FA enrollment UI.** The login flow handles the challenge returned by Laravel, and
   unenrolled administrators see a warning. Enrollment and recovery-code management need a
   dedicated security task.
2. **Registration and password reset are not exposed.** Self-registration is blocked by
   backend M-4; reset needs an approved contract and UI.
3. **Rate limiting behind the BFF.** Laravel throttles by request IP, so all users currently
   appear as the Next.js server IP. Production must configure trusted proxies/forwarded
   client IPs or add a per-account limiter.
4. **Cache Components redirect behavior.** A missing cookie produces a real 307 from the
   proxy. An expired cookie or role mismatch may render a 200 shell with a meta refresh to
   login/`/forbidden`; private content is not rendered, but this is not a strict HTTP
   redirect. Revisit if operators require 307/403 responses.
5. **No authenticated browser automation.** The auth journey was exercised over HTTP, not
   Playwright. Public Phase 1 navigation, loading/error boundaries and language persistence
   now have browser E2E coverage; login submission still does not. Keyboard, mobile, Nepali
   label wrapping and visual layout were not part of an automated check.
6. **Development SMS.** OTPs use the log driver locally; live SMS requires Twilio
   configuration and is still a production dependency.

## 6. Gate checklist

- [x] AD-FE-01 (BFF + HttpOnly cookie) approved and implemented.
- [x] Password login, OTP and 2FA challenge handled.
- [x] HttpOnly session cookie; no token in browser storage.
- [x] CSRF and origin checks on auth mutations.
- [x] Logout revokes the Laravel token.
- [x] Safe return paths and role guards on all app areas.
- [x] Forbidden and unauthorized states.
- [x] Real user identity and role-filtered navigation.
- [x] Automated tests, TypeScript, lint, formatting and production build pass.
- [x] Live login/logout/session/role verification completed.
- [ ] 2FA enrollment UI — deferred.
- [ ] Authenticated browser E2E — deferred; public Phase 1 E2E is covered by Playwright.
- [ ] M-4 registration policy — backend decision still open.

## 7. Next phase

Phase 3 (dashboards) can start after approval. It should build only backend-supported
summaries for farmer, staff and admin areas, use request-time Server Components, and keep
private data out of shared caches. No new endpoint should be invented.
