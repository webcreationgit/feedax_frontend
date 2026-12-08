# Admin Frontend — Part 1: Layout and Dashboard

**Updated:** 2026-11-30  
**Scope:** `/admin` layout, grouped sidebar, header, permission-aware navigation, admin
dashboard, reusable dashboard widgets, responsive behavior and loading/empty/error states.  
**Out of scope:** farmer, farm, staff, animal, feed, milk, report, role, consent, setting or
complete-notification management modules. Existing read-only admin directories were not
rebuilt; they reuse this shell.

## 1. Routes

| Route                 | Purpose                                         | Data                                                            |
| --------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `/admin`              | Admin dashboard                                 | Server dashboard reads plus request-scoped header notifications |
| `/admin/farmers`      | Existing read-only farmer directory             | Laravel `/farmers` search/filter/pagination                     |
| `/admin/farms`        | Existing read-only farm directory               | Laravel `/farms` search/filter/pagination                       |
| `/admin/staff`        | Existing read-only staff directory              | Laravel `/staff` search/filter/pagination                       |
| `/admin/users`        | Existing read-only user directory               | Laravel `/users` search/filter/pagination                       |
| `/admin/data-quality` | Existing read-only quality-flag queue           | Laravel `/data-quality-flags` filter/pagination                 |
| Planned module routes | Navigation previews only; no links are rendered | No requests; no fake destinations                               |

Only `/admin` was changed for dashboard functionality. Directory pages reuse the new shell
without duplicating navigation, header or list code.

## 2. Layout architecture

```text
src/app/(admin)/admin/layout.tsx
  requireRole("admin", "/admin")
  loadHeaderNotifications()
  <DashboardShell role="admin" user headerNotifications>
    <AdminSecurityNotice />
    {children}

src/components/layout/dashboard-shell.tsx
  collapsible desktop rail for admin only
  grouped SidebarNav with Soon badges
  breadcrumbs, search-unavailable control, notifications and profile menu

src/app/(admin)/admin/page.tsx
  server permission map → loadAdminDashboard(access, days)
  <Suspense fallback={<AdminDashboardLoading />}>
    <AdminDashboardView />
```

`layout.tsx` remains server-only. `DashboardShell` is the only client boundary needed for the
drawer, collapse state, active pathname, header menus and language switching.

## 3. Sidebar and navigation

The canonical configuration is `features/navigation/admin-navigation.ts`.

Implemented pages have an `href`. Planned modules have no `href` and:

- `planned: true`
- an admin translation label
- a Laravel permission when one exists
- `Soon` rendered by the shell

Only destinations permitted by `hasAdminPermission()` are visible. Super administrators use
Laravel’s super-admin fallback when an expanded permission list is unavailable.

| Group            | Implemented           | Planned preview                              |
| ---------------- | --------------------- | -------------------------------------------- |
| Main             | Dashboard             | —                                            |
| People and farms | Farmers, Farms, Staff | —                                            |
| Livestock        | —                     | Animals, Animal health, Reproduction         |
| Operations       | —                     | Feed, Milk, Visits, Follow-ups               |
| Engagement       | —                     | Loyalty, Feedback, Notifications             |
| Data and reports | Data quality          | Reports, Analytics                           |
| Administration   | User management       | Roles/permissions, Consent/privacy, Settings |

Sidebar behavior:

- Desktop widths `16rem` and `5rem`; the mobile drawer remains full width.
- Icon-only collapse preserves accessible names and announces unavailable previews.
- Active pages use `aria-current="page"`; nested pages highlight their directory.
- `findAdminNavigationItem()` chooses the longest implemented href, so `/admin/farmers/123`
  resolves to Farmers and unknown planned paths do not resolve.

## 4. Header

The admin header contains:

- Mobile navigation trigger.
- Desktop sidebar collapse/expand control.
- Breadcrumbs for implemented pages and the current page label on small screens.
- Disabled global-search entry, explicitly labelled unavailable because no backend search exists.
- Real notification dropdown with unread count and the newest notifications.
- Language selector.
- Administrator profile menu.

Profile/account self-service pages do not exist, so those entries are disabled rather than
linked. Logout calls the existing BFF flow through the shared `useLogout()` hook.

## 5. Dashboard

### 5.1 Period filter

- Server-supported ranges are `7` and `30` days.
- Query values are normalized by `normalizeAdminDashboardDays()`.
- `loadAdminDashboard()` builds one Nepal-business-date `[from, to]` window.
- The header displays the selected range and reporting date.

### 5.2 Eight supported KPI cards

| Card               | Source                                                 |
| ------------------ | ------------------------------------------------------ |
| Total farmers      | Laravel `/farmers?per_page=1` meta total               |
| Active farmers     | Laravel `/farmers?membership_status=active&per_page=1` |
| Total farms        | Laravel `/farms?per_page=1` meta total                 |
| Total animals      | Laravel `/animals?per_page=1` meta total               |
| Total staff        | Laravel `/staff?per_page=1` meta total                 |
| Milk production    | `/reports/company` milk summary `total_litres`         |
| Feed records       | `/reports/company` feed summary `records_included`     |
| Pending follow-ups | Open plus in-progress `/followups` meta totals         |

No growth percentages or fake chart data are shown. Each card accepts loading and unavailable
states.

### 5.3 Overview sections

- Farmer overview: registered, active and period-new counts.
- Livestock overview: registered, active and period-new counts.
- Milk overview: litres, records, coverage, missing days and reporting farms.
- Feed overview: included/excluded records, groups and converted quantities by base unit.
- Staff overview: active staff, in-scope staff, visits, completed visits, farmers served and
  overdue follow-ups, plus the first five staff rows.
- Operational alerts: pending follow-ups, overdue follow-ups and open flags.
- Open flags: the first five quality alerts.
- Recent activity: an explicit unavailable panel; no activity feed endpoint exists.

An informational panel appears when the company report is available and every period metric is
zero. This distinguishes “no activity” from “could not read.”

### 5.4 Missing endpoint

There is no global recent-activity audit feed.

Proposed Laravel responsibility:

```http
GET /api/v1/activity-feed?limit=10
```

Proposed response item:

```json
{
  "id": 1,
  "activity_type": "farmer_registered",
  "title": "Farmer registered",
  "related_entity_type": "farmer",
  "related_entity_id": 123,
  "occurred_at": "2026-11-30T06:15:00+05:45"
}
```

The backend owner should be the audit/activity-log module or the Admin reporting module. The
frontend must not fabricate rows until such an endpoint is approved.

## 6. API integration

All dashboard reads use the server token and `cache: "no-store"`.

| Read                | Endpoint                                                      |
| ------------------- | ------------------------------------------------------------- |
| Totals              | `/farmers`, `/farms`, `/animals`, `/staff` with `per_page=1`  |
| Active subsets      | corresponding status/employment statuses with `per_page=1`    |
| Pending follow-ups  | `/followups?status=open` and `in_progress`, both `per_page=1` |
| Period summaries    | `/reports/company?from=YYYY-MM-DD&to=YYYY-MM-DD`              |
| Staff activity      | `/reports/staff?from=...&to=...&per_page=100`                 |
| Open flags          | `/data-quality-flags?status=open&per_page=5`                  |
| Header unread count | `/notifications/unread-count`                                 |
| Header latest items | `/notifications?per_page=5`                                   |

Permission mapping is done before requesting: counts, company summaries, staff summaries and
flags are unavailable—not zero—when the permission is absent or Laravel refuses the read
(for example, before admin TOTP enrollment).

`StatCard`, `DropdownMenu` and table/list primitives were extended rather than duplicated.
No separate admin API client was introduced.

## 7. Authentication and authorization

- `layout.tsx` enforces the admin role before rendering.
- The dashboard page maps session roles/permissions to reads.
- Navigation hides—but does not secure—unpermitted links; Laravel secures every endpoint.
- Expired sessions redirect to login; role denials redirect to `/forbidden`.
- No token or contact data is exposed in browser code.

## 8. Rendering and responsiveness

- `/admin` is request-time and noindex.
- Dashboard data loads once on the server.
- `AdminDashboardLoading` streams a representative skeleton through Suspense.
- Interactive shells, dropdowns, collapse and language selection are small client islands.
- Grid layouts adapt from one mobile column through four desktop KPI columns.
- Tables remain horizontally scrollable where applicable.
- All admin controls preserve accessible names in collapsed and drawer states.

## 9. Tests and checks

Focused coverage:

- Navigation groups, implemented destinations, planned previews, permission filtering and
  breadcrumb resolution.
- Sidebar UI planned badge, active state and icon-only accessibility.
- Notification preview and unavailable state.
- Profile menu unavailable entries and logout availability.
- Dashboard reporting window normalization.
- `StatCard` loading behavior.

Run:

```bash
cd frontend
npx tsc --noEmit
npm test
npm run lint
npm run format:check
npm run build
```

## 10. Known limitations

- Planned navigation items have no target pages and intentionally cannot be opened.
- Global search has no backend endpoint; the header shows a disabled control.
- Header notifications are read-only. Laravel exposes read endpoints, but the dashboard does
  not mark notifications read and there is no notification management page yet.
- There is no chart library and no backend timeseries endpoint; milk/feed sections use
  supported numeric summaries.
- Browser responsiveness and drawer keyboard use still need manual review; jsdom cannot verify
  layout.
- No additional module CRUD was implemented.
