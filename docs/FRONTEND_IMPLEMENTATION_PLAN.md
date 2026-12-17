# Frontend Implementation Plan — Stage 2

**Rule:** one phase at a time. Each phase ends with a completion report and waits for
approval. No fake production data and no invented endpoints.

## 1. Status

| Phase | Scope                                     | Status                           |
| ----- | ----------------------------------------- | -------------------------------- |
| 1     | Foundation and application layout         | **Complete — awaiting approval** |
| 2     | Authentication, session, protected routes | **Complete — awaiting approval** |
| 3     | Farmer, staff and admin dashboards        | **Complete — awaiting approval** |
| 3a    | Admin workspace and directories           | **Complete — awaiting review**   |
| 4     | Farmer management                         | Next                             |
| 5     | Farm management                           | Pending                          |
| 6     | Staff and field operations                | Pending                          |
| 7     | Animal management and QR                  | Pending                          |
| 8     | Animal health and reproduction            | Pending                          |
| 9     | Feed and nutrition                        | Pending                          |
| 10    | Milk production                           | Pending                          |
| 11    | Consent, privacy and data quality         | Pending                          |
| 12    | Loyalty, support and notifications        | Pending                          |
| 13    | Reporting and analytics                   | Pending                          |
| 14    | Integration, security and quality review  | Pending                          |

## 2. Phase 2 — Authentication and user access (complete)

### Delivered

- BFF Route Handlers for password login, OTP request/verify, 2FA challenge, CSRF and logout.
- HttpOnly `feedax_session` cookie (Secure in production, `SameSite=Lax`, 12-hour lifetime);
  no token in browser storage.
- `/login` with mobile/password, OTP and 2FA steps, field/form errors and resend cooldown.
- Server session helper backed by `/auth/me`; normalized roles/permissions and role-aware
  navigation with real user identity.
- Guards in all four app layouts, safe `next` redirect, `/forbidden` and `/unauthorized`
  pages, plus an optimistic cookie-presence proxy for 307 redirects.
- Double-submit CSRF cookie plus `x-csrf-token`, Origin/`Sec-Fetch-Site` checks on auth
  mutations, and token revocation on logout.
- Tests for redirects, roles, CSRF, server API mapping and BFF cookie behavior.

### Gate result

35 tests pass; TypeScript, ESLint, Prettier and the production build pass. A live
password login, OTP login, TOTP challenge, role denial and logout were exercised against
the running Laravel API. Cookie handling and redirect safety were reviewed. No farmer
data is displayed yet.

### Decisions

1. AD-FE-01 approved and implemented (BFF + HttpOnly cookie).
2. The 2FA challenge is supported; enrollment/recovery-code UI is deferred, so an
   administrator without 2FA sees a warning rather than an enrollment flow.
3. Self-registration remains blocked by backend M-4; no registration route is exposed.

## 3. Phase 3 — Dashboards (complete)

### Delivered

- Farmer: own profile, farms, animal counts, seven-day milk totals/buckets and feed groups.
- Staff: assigned farmer count, scheduled visits, open/in-progress follow-ups and recent
  visit/follow-up rows.
- Admin: seven-day report-backed registrations, milk and feed totals, open data-quality
  flags and staff activity. List paginator totals are not presented as platform totals.
- Shared `Panel`, metric, unavailable-value and visit-row components; Nepali-first copy with
  English switching.
- Server Components wrapped in Suspense; private reads use the HttpOnly token and
  `cache: "no-store"`; failed reads render unavailable rather than zero.
- Business-date window and aggregation tests.

### Gate result

41 tests pass; TypeScript, ESLint, Prettier and the production build pass. Authenticated
farmer, staff and admin journeys were checked over HTTP with temporary records. The
administrator path was verified with a temporary TOTP enrolment; without enrolment, admin
report reads are unavailable and the existing security notice is shown. No test accounts
remain.

### Decisions

1. Farmer profile data is used only when `/farmers` returns exactly one row; a
   multi-profile privileged account gets an explicit no-profile state instead of an
   arbitrary farmer.
2. Admin platform figures come from `/reports/company` for the seven-day window, not from
   unscoped list totals.
3. Staff activity and data-quality reads retain Laravel's server-side scope; the frontend
   never widens them.
4. A failed private read is `unavailable`, never `0`.
5. Dashboard filters, charts and drill-downs remain future work.

## 3a. Admin workspace extension (complete)

- Grouped admin sidebar: Overview, People (Farmers, Staff, Users), Operations (Farms,
  Data quality); no generic workspace link.
- Permission-filtered links and direct page guards; Laravel remains authoritative.
- Read-only directory pages with server-side search, filters and pagination.
- Shared table, badge, empty, unavailable and pager primitives; Nepali/English copy.
- Create/edit/verify/review actions remain in Phases 4–13.

## 4. Phases 4–13 — Modules

Order: farmers → farms → staff/visits → animals → health/reproduction → feed → milk →
consent/privacy → loyalty/support/notifications → reports.

For each module:

1. Confirm endpoints and permissions in `API_DOCUMENTATION.md`.
2. Add typed service functions and feature types.
3. Build list/detail/form pages with shared components.
4. Map 401/403/404/422/429/500 states.
5. Add tests for validation, permission-shaped UI and failure states.
6. Update `API_INTEGRATION.md`, `IMPLEMENTATION_PROGRESS.md` and the completion report.

## 5. Dependencies and blockers

| Item                               | Impact                                        |
| ---------------------------------- | --------------------------------------------- |
| M-4 registration policy            | Login/registration scope in Phase 2           |
| M-7 approved content/SLA/retention | Loyalty, support, reports (Phases 11–13)      |
| M-10 deployment/TLS/domains        | Cookie security, CSP, HSTS                    |
| M-11 district/municipality dataset | Farmer/farm address forms                     |
| M-12 live SMS                      | OTP delivery in production; log driver in dev |
| Queue worker/scheduler             | Notifications, reports, retention             |

## 6. Quality gates for every phase

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check`,
  `npm run build`.
- Backend tests when API contracts change.
- Manual keyboard, mobile and Nepali-label review for new screens.
- No duplicated component, hook, service or validation rule.
- No `any`, no disabled lint rule, no unresolved build warning.
