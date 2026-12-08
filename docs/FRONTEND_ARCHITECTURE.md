# Frontend Architecture

## 1. Principles

- Next.js App Router with Server Components by default.
- Laravel is the only source of business rules and authorization truth.
- The browser never receives a long-lived API token.
- One shared design system and one API integration layer.
- Nepali is the default language; English is a persisted preference.
- Add a file only when it has a clear responsibility.

## 2. Route map

| URL                   | Route group         | Layout                            | Current content                                                                                         |
| --------------------- | ------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `/`                   | `(public)`          | Public header + footer            | Landing page                                                                                            |
| `/login`              | `(auth)`            | Centered auth layout              | Password, OTP and 2FA challenge login                                                                   |
| `/forbidden`          | `(auth)`            | Centered auth layout              | Role mismatch message                                                                                   |
| `/unauthorized`       | `(auth)`            | Centered auth layout              | Expired/missing session message                                                                         |
| `/dashboard`          | `(workspace)`       | `DashboardShell role="workspace"` | Session-guarded workspace                                                                               |
| `/admin`              | `(admin)`           | `DashboardShell role="admin"`     | Eight-card report-backed dashboard with period filter, sections, alerts and collapsible grouped sidebar |
| `/admin/farmers`      | `(admin)`           | `DashboardShell role="admin"`     | Farmer directory, filters and pagination                                                                |
| `/admin/farms`        | `(admin)`           | `DashboardShell role="admin"`     | Farm directory, filters and pagination                                                                  |
| `/admin/staff`        | `(admin)`           | `DashboardShell role="admin"`     | Staff directory, filters and pagination                                                                 |
| `/admin/users`        | `(admin)`           | `DashboardShell role="admin"`     | User accounts, roles and 2FA readiness                                                                  |
| `/admin/data-quality` | `(admin)`           | `DashboardShell role="admin"`     | Data-quality flag review queue                                                                          |
| `/staff`              | `(staff)`           | `DashboardShell role="staff"`     | Assigned-farmer, visit and follow-up dashboard                                                          |
| `/farmer`             | `(farmer)`          | `DashboardShell role="farmer"`    | Own farm, animal, milk and feed dashboard                                                               |
| `/api/auth/*`         | Route Handlers      | —                                 | BFF auth endpoints                                                                                      |
| `/design-system`      | `app/design-system` | Root layout                       | Dev-only showcase, 404 in production                                                                    |

Route groups do not appear in URLs. Multiple root layouts are not used, so navigation
between public and app areas preserves the root `LanguageProvider`. `src/proxy.ts`
optimistically redirects unauthenticated requests for the four app prefixes to
`/login?next=…`; the guarded layouts then verify the token and role with Laravel.

## 3. Folder responsibilities

```text
src/app/            routing, layouts, loading/error/not-found boundaries
src/components/ui/  reusable design-system components only
src/components/layout/  public and application shells
src/components/common/  shared non-domain pieces (loading, error, language, logo)
src/components/auth/    session-aware access, logout and security notices
src/features/       feature modules, admin directories and role navigation
src/lib/auth/       BFF handlers, cookies, CSRF, server session guards and redirects
src/lib/            env, i18n, formatting and API helpers
src/services/       typed public API service functions
src/hooks/          reusable client interaction hooks
src/types/          shared API and domain types
src/proxy.ts        optimistic cookie-presence redirect for app routes
```

Feature folders are created only when their phase starts. Empty placeholders are avoided.

## 4. Server and client boundaries

| Area                     | Type                         | Reason                                        |
| ------------------------ | ---------------------------- | --------------------------------------------- |
| Public landing           | Client                       | Uses the language context for copy            |
| Login page               | Server wrapper + client form | Safe redirect on the server; form interaction |
| Role shells              | Client                       | Drawer state, active route, language switch   |
| Role layouts/pages       | Server                       | Session guard and request-time user data      |
| Auth BFF routes          | Server Route Handlers        | HttpOnly cookie and Laravel token access      |
| Loading/error boundaries | Loading server; error client | Next.js convention                            |
| Design showcase          | Server plus client demos     | Only interactive demos are client             |
| Future data pages        | Server                       | Fetch with the server API client              |
| Future forms/filters     | Client                       | Local interaction and validation              |

Client components are leaves or shells; they never become the data-fetching layer.

## 5. Authentication data flow (implemented)

```text
Browser
  │  cookies only: feedax_session (HttpOnly) + feedax_csrf
  ▼
Next.js BFF Route Handlers / Server Components
  │  Authorization: Bearer <token read from HttpOnly cookie>
  ▼
Laravel /api/v1
  │  authentication, authorization, validation, business rules
  ▼
MySQL
```

1. The login page obtains a CSRF token, then posts credentials to `/api/auth/login`.
2. The BFF calls Laravel. A normal login returns a token/user; a 2FA account returns a
   short-lived challenge token and no session.
3. On success the BFF sets `feedax_session` and rotates `feedax_csrf`; it returns only the
   normalized user and `redirectTo`.
4. App navigation hits the proxy (optimistic cookie check), then the guarded layout calls
   `/auth/me` with the cookie token and enforces the role group.
5. Logout calls Laravel to revoke the token, clears both cookies and returns to login.

Reads happen in Server Components. Mutations use Route Handlers and revalidate only the
affected path. No component queries MySQL and no browser request carries a raw token.

## 6. Decisions

### AD-FE-01 — Token storage via a Next.js BFF (implemented)

- **Decision:** Laravel's Bearer token is stored server-side in `feedax_session`,
  `HttpOnly`, `Secure` in production, `SameSite=Lax`, 12-hour lifetime. The browser never
  reads it.
- **Reason:** The backend issues Bearer tokens. `localStorage` is XSS-exposable; keeping a
  token only in memory breaks refresh and multi-tab sessions.
- **Alternatives:** localStorage token (rejected), in-memory token (rejected), Laravel SPA
  session login (not implemented by the API).
- **Impact:** every authenticated read goes through the server; CSRF/origin checks are
  required on mutating Route Handlers; logout revokes the token and clears the cookie.
- **Status:** implemented and verified with live password, OTP and TOTP flows.

### AD-FE-02 — Role navigation is presentation only

- **Decision:** Each role shell exposes only its own pages. The admin shell uses grouped
  Main, People/Farms, Livestock, Operations, Engagement, Data/Reports and Administration
  navigation with permission-filtered links and disabled “Soon” previews. There is no generic
  workspace switcher. Staff/farmer shells keep their overview and workspace link.
- **Reason:** Four separate layouts must not duplicate a full navigation tree, and links to
  unreadable modules must not appear. Laravel still authorizes every read.
- **Impact:** Admin links appear only when the session has the matching permission; the
  admin logo returns to `/admin`. Module CRUD remains in its approved phase.
- **Status:** implemented for Phase 1 and extended for the admin workspace.

### AD-FE-04 — Tailwind CSS compiled through PostCSS

- **Decision:** Compile `globals.css` with `@tailwindcss/postcss` via
  `postcss.config.mjs`; the Turbopack-only CSS loader is removed.
- **Reason:** The loader repeatedly crashed `next dev` on Windows with child-process exit
  code `0xC0000142`, returning 500 for every route. PostCSS supports both dev and
  production with the same Tailwind 4 tokens and utilities.
- **Alternatives:** keep the Turbopack loader (broken in dev), switch to webpack only
  (unnecessary), hand-written CSS (rejected).
- **Impact:** No design, component or class changes; dev and production use one pipeline.
- **Status:** implemented and verified (dev routes 200, production build passes).

### AD-FE-03 — Route protection deferred to Phase 2

- **Decision:** Phase 1 did not add a fake session guard. App routes were previews until
  real authentication existed.
- **Reason:** A cookie check without a login flow would either lock every page or create a
  false sense of security.
- **Impact:** Phase 2 added server-side session guards, redirect-with-return-path, role
  checks and forbidden/unauthorized handling before any real data is shown.
- **Status:** closed by Phase 2.

### AD-FE-05 — Double-submit CSRF plus origin checks

- **Decision:** Auth mutations require an `x-csrf-token` matching the readable
  `feedax_csrf` cookie and a same-origin `Origin`/`Sec-Fetch-Site` check.
- **Reason:** The session cookie is ambient; without CSRF protection a third-party page
  could submit login/logout/OTP requests through the user's browser.
- **Impact:** the browser client must fetch `/api/auth/csrf`, send the header, and retry
  once after token rotation. Cookies remain `SameSite=Lax` as defense in depth.
- **Status:** implemented and tested.

### AD-FE-06 — Proxy is optimistic only

- **Decision:** `src/proxy.ts` checks cookie presence for app prefixes and returns a real
  307 to login; it does not validate the token or role.
- **Reason:** Proxy-only auth would duplicate Laravel's authority and cannot safely check
  API session state. A fast cookie check still avoids rendering the private shell when no
  session exists.
- **Impact:** every guarded layout repeats the authoritative `/auth/me` and role check;
  role denial or an expired token renders a message/meta-refresh to `/forbidden` or login.
- **Status:** implemented and verified.

## 7. Reuse rules

- Use Stage 1 components; do not recreate buttons, inputs, cards, tables or dialogs.
- Feature components compose shared components.
- One form strategy, one API client, one error envelope mapping.
- Role navigation is data (`features/navigation/role-navigation.ts`), not duplicated JSX.

## 8. Error handling

- `app/error.tsx` and per-role `error.tsx` render `RouteError`.
- `app/not-found.tsx` renders a translated 404 with the shared Card/Button.
- Loading states use `PageLoading` so the shell stays interactive.
- Laravel/network failures map to a single `ApiError` shape; the login form shows safe,
  translated field or form errors and never raw backend internals.
- `401` clears the session cookie and redirects to login with a safe `next`; `403` routes
  to `/forbidden`; unknown failures show a generic retry state.

## 9. Performance

- Server Components and static rendering where no request data is needed.
- No client-side data library is added until a real need is measured.
- Route-level loading uses skeletons, not spinners that block the whole shell.
- The design-system showcase is development-only and excluded from production output.
