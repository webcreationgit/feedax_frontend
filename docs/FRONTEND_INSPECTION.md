# Frontend Inspection — Stage 2 Readiness

**Inspected:** 2026-11-30
**Scope:** Stage 1 component library and the Laravel API contracts it will consume.
**Verdict:** Ready to start Phase 1. Authentication and protected-route enforcement
depend on a Phase 2 decision documented below.

> **Status note (2026-11-30):** This is the pre-Phase-2 readiness snapshot. Phase 2 is
> complete; the implemented BFF, guards and verification are in
> `PHASE_2_COMPLETION_REPORT.md` and `FRONTEND_SECURITY.md`.

## 1. Installed stack

| Item         | Version                                                  |
| ------------ | -------------------------------------------------------- |
| Next.js      | 16.4.6 (App Router, Turbopack, Cache Components enabled) |
| React        | 19.3.0                                                   |
| TypeScript   | 5.x, `strict: true`                                      |
| Tailwind CSS | 4.3.3 via `@tailwindcss/postcss`                         |
| Icons        | `lucide-react`                                           |
| Tests        | Vitest 5, jsdom, Testing Library (added in this phase)   |
| Formatter    | Prettier (added in this phase)                           |

No client state library, form library, schema validator, data-fetching library, or chart
library is installed. None was needed for Phase 1.

## 2. What Stage 1 provided

- 42 reusable component families in `src/components/ui`.
- Application shell primitives: `DashboardShell`, `Sidebar`, `SidebarNav`, `AppHeader`,
  `PageHeader`, `SectionHeading`, `Breadcrumbs`.
- Design tokens for colour, typography, spacing, radius, elevation and motion.
- Nepali/English dictionaries with a typed `TranslationKey` union.
- A development-only showcase at `/design-system`, gated to 404 in production.
- 15 component/utility tests were added in Phase 1 to close the previous testing gap.

The Stage 1 shell previously hard-coded four workspace links and was used by one
`(dashboard)` layout. It has been generalized for role layouts in Phase 1.

## 3. Routing before Phase 1

```text
/                 landing page
/dashboard        workspace overview (client component)
/admin            placeholder
/staff            placeholder
/farmer           placeholder
/login            placeholder
/design-system    development showcase
```

All role routes shared one layout and were publicly reachable. There was no route group
separation, no loading/error boundary, and no 404 page beyond Next's default.

## 4. Backend API findings

- API base: `/api/v1`, documented in `backend/docs/API_DOCUMENTATION.md`.
- **Authentication transport: Bearer personal access tokens**, returned once by
  `/auth/login`, `/auth/otp/verify` and `/auth/register`. This is not an SPA session-cookie
  login flow, even though Sanctum's `statefulApi()` middleware and stateful domains are
  configured.
- Successful responses use `{ success, message, data, meta? }`; errors use
  `{ success, message, errors? }`.
- Paginated lists return `data` + `meta` (`current_page`, `per_page`, `total`, `last_page`).
- Protected endpoints require `auth:sanctum`, `active`, and usually `2fa.enroll`.
- Validation failures are `422` with field-keyed `errors`.
- 401/403/404/429 are normalized by the backend. PII is not exposed by API resources.
- Module routes already exist for farmers, farms, animals, health, feed, milk, consent,
  privacy, data quality, loyalty, benefits, recognition, notifications, support, reports,
  staff, visits, follow-ups, users and regions.

### Authentication decision required in Phase 2

Because the API issues Bearer tokens, the browser must not receive a long-lived token in
`localStorage`. The proposed architecture is a Next.js BFF:

1. A Next Route Handler posts credentials to Laravel and receives the token.
2. The token is stored in an `HttpOnly`, `Secure` (production), `SameSite=Lax` cookie.
3. Server Components and server-side API helpers forward `Authorization: Bearer …`.
4. Browser mutations go through Next Route Handlers that verify origin/CSRF and never
   expose the token.

Alternatives considered: direct Bearer token in memory (lost on refresh, needs refresh
handling), token in `localStorage` (rejected: XSS-exposable), and Laravel session login
(not implemented by the current API). This is recorded as AD-FE-01 in
`FRONTEND_ARCHITECTURE.md` and requires confirmation in Phase 2.

## 5. Missing Stage 2 documents

These did not exist before this phase and were created: `FRONTEND_ARCHITECTURE.md`,
`FRONTEND_IMPLEMENTATION_PLAN.md`, `FRONTEND_SECURITY.md`, `API_INTEGRATION.md`,
`RENDERING_STRATEGY.md`, `FRONTEND_SKILL_USAGE.md`, `I18N_GUIDELINES.md`,
`TESTING_GUIDELINES.md`, `IMPLEMENTATION_PROGRESS.md`, `PHASE_1_COMPLETION_REPORT.md`.

## 6. Tooling gaps found and closed

| Gap                                   | Resolution                                            |
| ------------------------------------- | ----------------------------------------------------- |
| No test runner                        | Vitest + jsdom + Testing Library, 15 tests            |
| No formatter                          | Prettier with `format` / `format:check` scripts       |
| No security headers                   | Added baseline headers and CSP in `next.config.ts`    |
| No loading/error/404 boundaries       | Added root and role-level boundaries                  |
| No role-specific layouts              | Added workspace, admin, staff and farmer route groups |
| Stale `.next` types after route moves | Removed `.next`; `next build` regenerates route types |

## 7. Risks and open items

1. **Route protection is not implemented yet.** Phase 1 exposes preview routes; Phase 2
   must add a server-side session guard before any real data is connected. This was
   deliberately deferred rather than faking authentication.
2. **CSP uses `'unsafe-inline'` for scripts** because Next injects inline bootstrap code.
   A nonce-based CSP requires dynamic rendering and is scheduled for Phase 14.
3. **HSTS/TLS and production domains remain unconfirmed** (backend M-10).
4. **No E2E browser test tooling** is installed. Playwright should be added when the login
   journey exists.
5. **No shared cache may hold private records.** Every authenticated fetch must opt out of
   shared caching.
6. **The design system was not visually re-reviewed** as part of this phase; pages were
   verified by build and HTTP checks only.

## 8. Readiness conclusion

The component library, API contracts and module routes are sufficient to begin Phase 1
and, after the BFF decision, Phase 2. No new backend endpoints are required for the
application shell.
