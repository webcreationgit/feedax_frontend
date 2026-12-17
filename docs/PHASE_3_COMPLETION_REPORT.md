# Phase 3 Completion Report — Farmer, Staff and Admin Dashboards

**Date:** 2026-11-30
**Status:** Complete — awaiting approval
**Scope:** Backend-supported summary dashboards for the three role areas

## 1. Summary

Phase 3 replaces the role placeholders with request-time dashboards built only from existing
Laravel endpoints. Each dashboard is a Server Component wrapped in Suspense; private reads
use the BFF's HttpOnly session token and are never shared-cached.

The implementation deliberately does not invent totals. Admin platform figures come from the
seven-day company report, not from paginator totals that may be scoped. Failed reads render
as unavailable instead of zero. Staff and data-quality reads retain Laravel's server-side
scope.

No backend endpoint, permission or response field was added for this phase.

## 2. Delivered

### 2.1 Shared dashboard layer

- `src/features/dashboard/types.ts` — serializable profile, farm, animal, milk, feed, visit,
  follow-up, flag and staff-activity types.
- `src/features/dashboard/data.ts` — server-only loaders for farmer, staff and admin data;
  seven-day period parameters; unavailable-on-failure behavior.
- `src/features/dashboard/period.ts` — Nepal business date, seven-day window and date labels.
- `src/features/dashboard/summary.ts` — farmer total aggregation with nullable availability.
- `src/features/dashboard/labels.ts` — enum labels and badge tones for visit/follow-up/flag
  values.
- `src/features/dashboard/dashboard-ui.tsx` and `visit-row.tsx` — shared panels, mini metrics,
  unavailable values and visit rows.

`callLaravel` now exposes optional pagination metadata, and `getSessionToken` was added for
private server-side reads.

### 2.2 Farmer dashboard

- Resolves the farmer profile only when `/farmers` returns exactly one row; a privileged user
  with multiple profiles sees an explicit no-profile state rather than an arbitrary farmer.
- Loads owned farms with `/farms?owner_farmer_code=…`.
- For each farm, loads the animal summary, seven-day milk summary and seven-day feed summary.
- Shows farm/animal counts, milk records, missing days, feed groups and farm-level status.
  Visits and follow-ups remain on the staff dashboard.
- Failed metric reads show unavailable; API-reported zeros remain zero.

### 2.3 Staff dashboard

- Loads assigned farmers, scheduled/completed/missed/cancelled visit counts and follow-up
  lists from `/farmers`, `/farm-visits` and `/followups`.
- Open follow-ups count both `open` and `in_progress`.
- Recent visits and follow-ups are merged by their real dates and shown in localized rows.
- Empty assignments and empty follow-up/visit lists have explicit states.

### 2.4 Admin dashboard

- Uses `/reports/company` for seven-day new farmer, farm and animal counts plus milk and feed
  report totals.
- Uses `/reports/staff` for staff activity rows: visits, completed visits, open follow-ups and
  overdue follow-ups.
- Uses `/data-quality-flags?status=open` for open quality flags.
- Staff and flag data remain subject to Laravel's role/assignment scope; the frontend does
  not widen it.
- Administrators without TOTP enrollment receive unavailable report values and the existing
  security notice instead of a fabricated dashboard.

### 2.5 Pages and localization

- `/farmer`, `/staff` and `/admin` now render the dashboards inside Suspense with role
  guards; `/admin` keeps its 2FA notice.
- Nepali-first copy with complete English equivalents for dashboard labels, empty states,
  periods, metrics and activity rows.
- All dashboard views are client components receiving serializable server data, so language
  switching updates the rendered copy without another private fetch.

## 3. Metric and availability rules

1. Admin registration/milk/feed figures are **date-window report totals**, not all-time
   platform totals. Their labels and seven-day hint state the window.
2. A failed or forbidden private read is `unavailable`, never `0`.
3. An empty list is an explicit localized empty state.
4. Farmer ownership and staff scope are enforced by Laravel. The UI's role checks are only
   presentation-level defense in depth.
5. The seven-day window uses Nepal business dates and includes today.

## 4. Verification

The frontend dev server ran on `http://localhost:3000`; Laravel ran on
`http://127.0.0.1:8123` against local MySQL on port 3310. Temporary users and records were
created only for the smoke run, then removed.

| Check                     | Result                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Automated tests           | 11 files, 41 tests passed                                                                                  |
| TypeScript                | `npx tsc --noEmit` passed                                                                                  |
| ESLint                    | `npm run lint` passed                                                                                      |
| Prettier                  | `npm run format:check` passed                                                                              |
| Production build          | `npm run build` passed; `/farmer`, `/staff`, `/admin` partial-prerender with request-time data             |
| Farmer dashboard          | Live profile, farm, 1 animal, 12.5 L milk, 4.5 kg/day feed group, scheduled visit and open follow-up       |
| Staff dashboard           | Live assigned farmer, scheduled visit and overdue open follow-up                                           |
| Admin dashboard           | Temporary TOTP-enrolled super-admin saw 1 new farmer/farm/animal, 12.5 L milk, 1 feed record, 1 open flag  |
| Admin unenrolled behavior | Report/flag reads unavailable with the 2FA security notice; no zero values substituted                     |
| Cleanup                   | Temporary users, TOTP enrollment, farmer/farm/animal, milk/feed records, visit, follow-up and flag removed |

The database was left with zero farmer records after cleanup. One local admin review
account remains for manual workspace inspection; no probe scripts remain.

## 5. Known limitations and follow-ups

1. **No authenticated browser E2E.** The three journeys were exercised over HTTP; dashboard
   content, responsive layout and language switching were not automated in a browser.
2. **Admin 2FA enrollment UI remains deferred.** Dashboard data for administrators is
   intentionally unavailable until enrollment; the enrollment/recovery-code flow is still a
   separate security task.
3. **Backend scope for non-admin admin-area roles.** Manager/data-analyst accounts without
   assigned farmers can see empty staff/flag lists because Laravel scopes those reads. The
   frontend displays the API result rather than widening scope.
4. **Farmer dashboard fan-out.** Each owned farm triggers three summary reads. This is
   acceptable for normal farm counts but should be revisited if a farmer can own many farms.
5. **No filters, charts or drill-downs.** Phase 3 is a summary view; detailed module pages
   belong to later phases.
6. **Admin report window.** Company report totals cover the selected seven days, not an
   all-time platform count. Any future all-time KPI needs a backend-supported contract.

## 6. Gate checklist

- [x] Farmer own profile/farm/animal/milk/feed summary.
- [x] Staff assigned farmers, visits and follow-ups.
- [x] Admin platform summary, data quality and staff activity from supported reports.
- [x] Explicit empty and unavailable states; no fake zeros.
- [x] Server Components plus Suspense; private reads are request-time.
- [x] Nepali primary and English secondary copy.
- [x] Tests, TypeScript, ESLint, Prettier and production build pass.
- [x] Live role smoke checks completed with temporary data and cleaned up.
- [ ] Authenticated browser E2E — deferred.
- [ ] Admin 2FA enrollment UI — deferred.

## 7. Next phase

Phase 4 (farmer management) can start after approval. It should confirm the farmer list,
detail, address, assignment and change-request contracts before adding any new UI.

## Addendum — Admin workspace extension

The admin area now has a standalone grouped sidebar (Overview, People, Operations) and
read-only directories at `/admin/farmers`, `/admin/farms`, `/admin/staff`, `/admin/users`
and `/admin/data-quality`. Lists use Laravel-side search, filters and pagination; links are
permission-filtered; direct visits are guarded; failures remain unavailable rather than
empty. The generic workspace link is gone from the admin shell.

All six admin routes returned 200 in live checks. Temporary farmer, farm, staff and flag
rows were rendered and filtered, then removed. Verification: 13 test files / 46 tests,
TypeScript, ESLint, Prettier and the production build all pass. Create/edit/verify/review
actions remain in the module phases.
