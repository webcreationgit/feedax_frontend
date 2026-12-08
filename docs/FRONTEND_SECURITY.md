# Frontend Security

Laravel enforces authentication, authorization, validation and business rules. Frontend
controls improve defense in depth; they are never treated as the security boundary.

## 1. Implemented in Phase 1

### 1.1 Security headers

`next.config.ts` applies to every route:

- `Content-Security-Policy`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `frame-ancestors 'none'` (CSP)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
- `Strict-Transport-Security: max-age=31536000` (ignored over plain HTTP)
- `X-Powered-By` removed via `poweredByHeader: false`

CSP currently allows `'self'` plus the configured API origin for `connect-src`, `'self'`
and inline styles for Tailwind, and `'self' 'unsafe-inline'` for scripts because Next.js
injects inline bootstrap scripts. Development also allows `'unsafe-eval'` and WebSocket
connections for HMR.

### 1.2 Secrets

- Only `NEXT_PUBLIC_*` values are read in `src/lib/env.ts`.
- No API token, Sanctum cookie, database credential or server secret is present in client
  code.
- No `localStorage` token storage exists.

### 1.3 Rendering safety

- No `dangerouslySetInnerHTML` in application code.
- User content will be rendered as text unless an approved sanitizer is added.
- External links will use `rel="noopener noreferrer"` when introduced.
- Error pages never render stack traces or backend internals.

### 1.4 Authorization stance

- Role navigation is filtered from the real roles returned by `/auth/me`, but this is
  **not** authorization.
- Every API call relies on Laravel permissions and policies; the backend remains the
  security boundary.
- App layouts guard against missing/expired sessions, and `src/proxy.ts` adds an optimistic
  cookie-presence redirect. Neither replaces Laravel authorization.
- Hidden links, route groups and role checks are usability measures, never access control.
- Pages must not infer ownership from an ID supplied in the URL.

## 2. Implemented in Phase 2

### 2.1 BFF and session cookie

The API issues Sanctum Bearer tokens; the browser never receives one.

- `POST /api/auth/login`, `/api/auth/otp/request`, `/api/auth/otp/verify` and
  `/api/auth/2fa/challenge` call Laravel from Route Handlers.
- The token is stored in `feedax_session`: `HttpOnly`, `Path=/`, `SameSite=Lax`,
  `Max-Age=43200` (12 hours), and `Secure` outside local development.
- Server Components and the server API client read the cookie and send
  `Authorization: Bearer …` to Laravel.
- `POST /api/auth/logout` revokes the Laravel token and clears both auth cookies.
- The token is never written to `localStorage`, `sessionStorage`, client props or logs.

### 2.2 Guards and redirects

- Each app layout calls `requireSession`/`requireRole`; a missing or expired session clears
  the cookie and redirects to `/login?next=…`, while a role mismatch redirects to
  `/forbidden`.
- `next` is validated to a same-origin relative path before use.
- `/unauthorized` explains an expired session; `/forbidden` explains a role mismatch.
- `src/proxy.ts` checks only cookie presence for `/dashboard`, `/admin`, `/staff` and
  `/farmer`, returning a real 307 to login. It is deliberately optimistic and cannot grant
  access; the layout and Laravel still verify the token and role.
- 401 clears the cookie; 403 renders a forbidden state instead of retrying.

### 2.3 Two-factor authentication

The password step may return a short-lived 2FA challenge instead of a session. The BFF
forwards the TOTP code and only sets the session cookie after Laravel accepts it. An
administrator without 2FA sees a warning; enrollment/recovery-code screens are not part of
Phase 2.

## 3. CSRF and request-origin checks

- `GET /api/auth/csrf` sets a non-HttpOnly `feedax_csrf` cookie and returns the same token.
- Every auth mutation requires `x-csrf-token` matching the cookie value (double-submit).
- Auth mutations also require an allowed `Origin` (or `Sec-Fetch-Site: same-origin`);
  cross-site requests are rejected before Laravel is called.
- Tokens are rotated on successful login/OTP/2FA; the client discards its cached token
  after each successful mutation and retries once after a verification failure.
- The CSRF token is not an authentication credential and grants no access on its own.
- Never accept a redirect target from an untrusted query parameter.
- Never perform state-changing operations on GET.

## 4. XSS and content

- React escapes text by default.
- Do not inject HTML from the API.
- Do not trust farmer-entered free text, names, notes or filenames.
- Avoid URL-based `javascript:` values; validate links before rendering.
- File uploads will be validated server-side; the frontend only improves UX.

## 5. Caching and privacy

- Private data must never enter a shared cache.
- Authenticated fetches use request-time rendering and `no-store`.
- Browser caches must not store private API responses.
- The design-system showcase is 404 in production.
- Logs must not include tokens, OTPs, passwords or personal data.

## 6. Known gaps

| Gap                                           | Plan                                                                                    |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| 2FA enrollment/recovery UI absent             | Add a dedicated enrollment flow; challenge handling is already implemented              |
| Rate limits key on Laravel's request IP       | Behind the BFF all users share the Next server IP; add trusted-proxy/client-IP handling |
| No password reset or registration             | Registration blocked by backend M-4; add reset only after a contract is approved        |
| CSP allows inline scripts                     | Phase 14 nonce-based CSP with dynamic rendering                                         |
| HSTS/TLS domains unconfirmed                  | Backend M-10                                                                            |
| No authenticated E2E or axe tests             | Public Phase 1 E2E exists; add auth E2E and axe in Phase 14 or a hardening task         |
| API origin baked into CSP at build            | Document deployment env; verify at release                                              |
| Expired/role-denied redirect may meta-refresh | Server guard still blocks content; revisit rendering strategy if strict 307 is required |
| No error reporting service                    | Decide in Phase 14; never send PII                                                      |

## 7. Security review checklist for each phase

- [ ] No secret or token in client code.
- [ ] No `any`, unsafe cast or ignored auth error.
- [ ] Permissions checked by the backend, not only the UI.
- [ ] Validation errors are displayed safely.
- [ ] No user HTML injection.
- [ ] Private data fetched server-side with `no-store`.
- [ ] Redirect targets constrained to internal paths.
- [ ] Forms prevent duplicate submission and include labels/errors.
- [ ] Keyboard, focus and screen-reader behavior checked.
- [ ] `npm run lint`, `npm test`, `npm run build` pass.
