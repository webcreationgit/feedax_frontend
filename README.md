# FEEDAX – MERO KISAN — Frontend

Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4.

## Commands

```bash
npm run dev          # http://localhost:3000
npm run build        # production build
npm run start        # serve the production build
npm run lint         # ESLint
npm test             # Vitest (single run)
npm run test:watch   # Vitest watch mode
npm run test:e2e     # Playwright browser tests
npm run format       # Prettier write
npm run format:check # Prettier check
```

## Configuration

Copy `.env.example` to `.env.local` and adjust the API URL if needed:

```env
NEXT_PUBLIC_APP_NAME="FEEDAX MERO KISAN"
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Only `NEXT_PUBLIC_*` values may be used in the browser. The Laravel token is stored in the
BFF's HttpOnly cookie and is never available to client JavaScript.

If port 8000 is already used by another local project, start the API on a free port and
point `NEXT_PUBLIC_API_URL` at it. The frontend origin must also be in the backend CORS
allow-list (`FRONTEND_URLS`); the default dev origin is `http://localhost:3000`.

## Structure

- `src/app/(public)` — public landing layout.
- `src/app/(auth)` — login, forbidden and unauthorized pages.
- `src/app/(workspace)` — session-guarded `/dashboard`.
- `src/app/(admin)`, `(staff)`, `(farmer)` — role-guarded layouts and routes.
- `src/app/api/auth` — BFF login/OTP/2FA/CSRF/logout Route Handlers.
- `src/app/design-system` — development-only component showcase (404 in production).
- `src/components/ui` — reusable design-system components.
- `src/components/layout` — public header/footer and application shell.
- `src/components/common` — shared loading, error, logo and language controls.
- `src/components/auth` — access messages, logout and admin 2FA notice.
- `src/features` — feature modules and role navigation configuration.
- `src/lib/auth` — server client, session guards, cookies, CSRF, redirects and handlers.
- `src/lib` — environment, i18n, formatting and other shared utilities.
- `src/services` — public API client (not the authenticated server client).
- `src/proxy.ts` — optimistic cookie-presence guard for app routes.
- `tests/e2e` — Playwright navigation, boundary and language tests.
- `src/hooks`, `src/types`, `src/utils` — shared hooks, types and helpers.

## Phase status

Stage 1 (design system and components) and Stage 2 Phases 1–3 are complete. Phase 2 adds
the HttpOnly-cookie BFF, password/OTP/2FA login, logout, server session guards, CSRF/origin
checks and forbidden/unauthorized pages. Phase 3 adds backend-supported farmer, staff and
admin dashboards with Nepali/English copy, request-time Server Components and explicit
empty/unavailable states. Admin Part 1 adds a grouped, permission-aware sidebar with planned
“Soon” previews, a collapsible header with breadcrumbs and real notifications, an eight-card
admin dashboard with a 7/30-day period filter and unavailable states for missing reads.
Read-only farmer, farm, staff, user and data-quality directories reuse the same shell with
server-side search, filters and pagination. Registration, password reset and 2FA enrollment
UI are not implemented; registration is blocked by backend M-4, and an unenrolled
administrator sees dashboard data reported as unavailable while the security notice is shown.

Playwright covers public navigation, auth redirects, the root loading/error boundaries and
language persistence. The dev-only loading/error probes under `/design-system/boundaries`
return 404 in production. Run `npm run test:e2e`; Chromium must be installed with
`npx playwright install chromium` once.

## Documentation

- `docs/FRONTEND_ARCHITECTURE.md` — routing, boundaries, decisions.
- `docs/FRONTEND_INSPECTION.md` — readiness findings.
- `docs/FRONTEND_IMPLEMENTATION_PLAN.md` — phase plan and gates.
- `docs/FRONTEND_SECURITY.md` — implemented and planned security controls.
- `docs/API_INTEGRATION.md` — Laravel contract and integration rules.
- `docs/ADMIN_FRONTEND.md` — admin layout, navigation and dashboard contract.
- `docs/RENDERING_STRATEGY.md` — static/dynamic and caching rules.
- `docs/I18N_GUIDELINES.md`, `docs/TESTING_GUIDELINES.md`.
- `docs/IMPLEMENTATION_PROGRESS.md` — phase checklist and verification log.
- `docs/PHASE_1_COMPLETION_REPORT.md` — foundation/layout report (historical).
- `docs/PHASE_2_COMPLETION_REPORT.md` — authentication/BFF report.
- `docs/PHASE_3_COMPLETION_REPORT.md` — current dashboards report.
- `docs/DESIGN_SYSTEM.md`, `docs/COMPONENT_INVENTORY.md`,
  `docs/COMPONENT_GUIDELINES.md`.

Read the root [PROJECT.md](../PROJECT.md) and [DATABASE.md](../DATABASE.md) before
creating data-related code.
