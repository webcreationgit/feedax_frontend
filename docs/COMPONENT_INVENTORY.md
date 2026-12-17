# Component Inventory

All shared UI components live in `src/components/ui`. Layout components live in
`src/components/layout`. "Server" means the component has no `"use client"` directive and
can render inside a React Server Component; it may still be imported by a client parent.

## 1. Foundation

| Component     | File                    | Props                                                                                      | Variants / notes                                                                                                                 | Client? |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Button        | `ui/button.tsx`         | Native button props, `variant`, `size`, `loading`                                          | `primary`, `secondary`, `outline`, `ghost`, `danger`, `dangerSoft`; `sm`, `md`, `lg`, `icon`; exports `buttonStyles()` for links | No      |
| IconButton    | `ui/icon-button.tsx`    | Native button props minus `aria-label`, `label` (required), `variant`, `size`              | Uses button variants; `sm` (32 px), `md` (36 px)                                                                                 | No      |
| Input         | `ui/input.tsx`          | Native input props, `invalid`                                                              | Exports `fieldStyles()` shared with select/textarea                                                                              | No      |
| PasswordInput | `ui/password-input.tsx` | Native input props minus `type`, `showLabel`, `hideLabel`, `invalid`                       | Visibility toggle with `aria-pressed`; invalid border state                                                                      | Yes     |
| Textarea      | `ui/textarea.tsx`       | Native textarea props, `invalid`, `rows`                                                   | Resizable, shared field styles                                                                                                   | No      |
| Select        | `ui/select.tsx`         | Native select props, `invalid`                                                             | Native select + shared chevron                                                                                                   | No      |
| SearchInput   | `ui/search-input.tsx`   | Native input props minus `type`, `label`, `invalid`                                        | Magnifier icon, visually hidden label                                                                                            | No      |
| Checkbox      | `ui/checkbox.tsx`       | Native input props minus `type`, `label`, `description`                                    | Native `accent-brand-700`                                                                                                        | No      |
| Radio         | `ui/checkbox.tsx`       | Same as Checkbox                                                                           | Native radio                                                                                                                     | No      |
| Switch        | `ui/switch.tsx`         | `label`, `description`, `checked`, `defaultChecked`, `onCheckedChange`, `disabled`, `name` | Controlled or uncontrolled, `role="switch"`                                                                                      | Yes     |
| Label         | `ui/label.tsx`          | Native label props                                                                         | Single label style                                                                                                               | No      |
| Badge         | `ui/badge.tsx`          | Native span props, `tone`, `dot`                                                           | `neutral`, `brand`, `success`, `warning`, `danger`, `info`, `violet`                                                             | No      |
| StatusBadge   | `ui/status-badge.tsx`   | `status`, `label`, `className`                                                             | Fixed map for active/inactive/pending/suspended/archived/draft/completed                                                         | No      |
| Avatar        | `ui/avatar.tsx`         | `name`, `size`                                                                             | Initials only; `sm`, `md`, `lg`; handles Devanagari                                                                              | No      |
| Tooltip       | `ui/tooltip.tsx`        | `content`, `children`                                                                      | CSS hover/focus hint                                                                                                             | No      |
| Separator     | `ui/separator.tsx`      | Native div props, `orientation`                                                            | Horizontal or vertical hairline                                                                                                  | No      |
| Spinner       | `ui/spinner.tsx`        | `className`                                                                                | Decorative SVG, `animate-spin`                                                                                                   | No      |
| Skeleton      | `ui/skeleton.tsx`       | `className`                                                                                | Pulse block                                                                                                                      | No      |
| Progress      | `ui/progress.tsx`       | `value`, `max`, `label` (required)                                                         | `role="progressbar"` with value attributes                                                                                       | No      |

## 2. Layout and navigation

| Component           | File                              | Props                                                                                                          | Notes                                                                                                                                                    | Client? |
| ------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| DashboardShell      | `layout/dashboard-shell.tsx`      | `children`, `role` (`workspace`, `admin`, `staff`, `farmer`), `user`, `headerNotifications`                    | Desktop rail with mobile drawer; admin adds collapse, breadcrumbs, search/state entry, real notifications and profile menu; other shells keep role badge | Yes     |
| Sidebar             | `layout/sidebar.tsx`              | `sections`, `navLabel`, `onNavigate`, `closeButton`, `footer`, `collapsed`                                     | Presentational shell; parent controls desktop icon-only rail; mobile drawer always full                                                                  | No      |
| SidebarNav          | `layout/sidebar-nav.tsx`          | `sections`, `onNavigate`, `collapsed`, `badge` on items                                                        | Route-aware active state, collapsible groups, disabled planned rows with “Soon”, keyboard focus rings                                                    | Yes     |
| AppHeader           | `layout/app-header.tsx`           | `onMenuClick`, `menuLabel`, `onToggleSidebar`, `sidebarCollapsed`, `sidebarToggleLabel`, `actions`, `children` | Sticky top bar with mobile trigger and optional desktop collapse control                                                                                 | No      |
| HeaderNotifications | `layout/header-notifications.tsx` | `summary`                                                                                                      | Read-only preview of the newest Laravel notifications with an unread badge; “view all” is not linked until the module exists                             | Yes     |
| SiteHeader          | `layout/site-header.tsx`          | none                                                                                                           | Public header with links, language switch and sign-in                                                                                                    | Yes     |
| SiteFooter          | `layout/site-footer.tsx`          | none                                                                                                           | Public footer with translated copy                                                                                                                       | Yes     |
| PageHeader          | `ui/page-header.tsx`              | `title`, `description`, `eyebrow`, `back`, `actions`                                                           | Page title with optional back link                                                                                                                       | No      |
| SectionHeading      | `ui/section-heading.tsx`          | `title`, `description`, `action`, `as`                                                                         | `h2` (default) or `h3`                                                                                                                                   | No      |
| Breadcrumbs         | `ui/breadcrumbs.tsx`              | `items`, `label`                                                                                               | `aria-current="page"` on the last item                                                                                                                   | No      |

## 3. Data display

| Component       | File                      | Props                                                                                                                                          | Notes                                                                             | Client? |
| --------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------- |
| Card            | `ui/card.tsx`             | Native div props, `padded`                                                                                                                     | Exports `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | No      |
| StatCard        | `ui/stat-card.tsx`        | `label`, `value?`, `hint`, `icon`, `tone`, `loading`                                                                                           | Seven tones; tinted icon tile; loading renders a card skeleton                    | No      |
| DataTable       | `ui/data-table.tsx`       | Generic `columns`, `rows`, `rowKey`, `caption`, `empty`, `loading`, `loadingRows`                                                              | Typed columns with align and sort direction; overflow scroll; skeleton rows       | No      |
| TableToolbar    | `ui/table-toolbar.tsx`    | `left`, `right`                                                                                                                                | Responsive action/search row                                                      | No      |
| Pagination      | `ui/pagination.tsx`       | `page`, `pageCount`, `onPageChange`, `ariaLabel`, `previousLabel`, `nextLabel`, `perPage`, `perPageOptions`, `onPerPageChange`, `perPageLabel` | Compact page window with ellipses                                                 | Yes     |
| EmptyState      | `ui/empty-state.tsx`      | `title`, `description`, `icon`, `action`, `compact`                                                                                            | Centred illustration circle                                                       | No      |
| ErrorState      | `ui/error-state.tsx`      | `title`, `description`, `action`                                                                                                               | `role="alert"` danger panel                                                       | No      |
| DescriptionList | `ui/description-list.tsx` | `items` (`label`, `value`)                                                                                                                     | Key/value detail rows                                                             | No      |
| Timeline        | `ui/timeline.tsx`         | `items` (`title`, `description`, `meta`, `icon`, `tone`)                                                                                       | Vertical activity list with connector                                             | No      |
| Alert           | `ui/alert.tsx`            | `tone`, `title`, `children`, `action`                                                                                                          | `info`, `success`, `warning`, `danger`                                            | No      |

## 4. Forms

| Component   | File                  | Props                                                       | Notes                                                                      | Client? |
| ----------- | --------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------- | ------- |
| FormField   | `ui/form-field.tsx`   | `label`, `htmlFor`, `required`, `hint`, `error`, `children` | Label, asterisk, hint and `role="alert"` error; ids derived from `htmlFor` | No      |
| FormSection | `ui/form-section.tsx` | `title`, `description`, `columns` (1 or 2)                  | Native `fieldset`/`legend` and responsive grid                             | No      |
| FormActions | `ui/form-actions.tsx` | `children`, `sticky`                                        | Right-aligned action row                                                   | No      |
| FileUpload  | `ui/file-upload.tsx`  | Native input props minus `type`, `label`, `hint`, `icon`    | Dashed drop-zone look; native file input remains accessible                | No      |

## 5. Overlays

| Component    | File                   | Props                                                                                                                        | Notes                                                                                  | Client? |
| ------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------- |
| Dialog       | `ui/dialog.tsx`        | `open`, `onClose`, `title`, `description`, `label`, `children`, `footer`, `size`, `placement`, `closeLabel`, `bodyClassName` | Native `<dialog>`; centre or left-side sheet; Escape and backdrop close                | Yes     |
| DropdownMenu | `ui/dropdown-menu.tsx` | `triggerLabel`, `entries`, `triggerIcon`, `iconOnly`, `variant`, `size`, `align`, `panelClassName`                           | Menu items with icons, optional descriptions, separators, danger tone, arrow-key focus | Yes     |

## 6. Authentication

| Component           | File                                        | Props                                                                             | Notes                                                                                              | Client? |
| ------------------- | ------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------- |
| AccessMessage       | `components/auth/access-message.tsx`        | `titleKey`, `descriptionKey`, `primaryHref`, `primaryLabelKey` (`TranslationKey`) | Centered card for forbidden/unauthorized states; home link                                         | Yes     |
| AdminSecurityNotice | `components/auth/admin-security-notice.tsx` | `twoFactorEnabled`                                                                | Renders a warning when an administrator has not enrolled in 2FA                                    | Yes     |
| LogoutButton        | `components/auth/logout-button.tsx`         | `className`                                                                       | Revokes the session through the BFF, redirects to `/login`                                         | Yes     |
| ProfileMenu         | `components/layout/profile-menu.tsx`        | `name`                                                                            | Disabled Profile/Account entries plus working logout; uses `hooks/use-logout.ts` with LogoutButton | Yes     |

The login form is route-specific at `app/(auth)/login/login-form.tsx`; it composes shared
inputs, buttons and form fields rather than duplicating the design system.

## 7. Application boundaries

| Component   | File                                 | Props            | Notes                                            | Client? |
| ----------- | ------------------------------------ | ---------------- | ------------------------------------------------ | ------- |
| PageLoading | `components/common/page-loading.tsx` | none             | Shared skeleton with an announced loading status | Yes     |
| RouteError  | `components/common/route-error.tsx`  | `error`, `retry` | Shared error boundary content with retry         | Yes     |
| NotFound    | `app/not-found.tsx`                  | none             | Bilingual 404 with home/dashboard links          | Yes     |

Role navigation is configuration, not a component:
`features/navigation/role-navigation.ts` exports `AppRole`, `roleNavigation` and
`roleLabelKeys`. It is covered by `role-navigation.test.ts`.

Admin navigation is also configuration:
`features/navigation/admin-navigation.ts` exports grouped sections, `hasAdminPermission`,
`visibleAdminNavigation` and `findAdminNavigationItem`. Implemented pages have an href;
planned modules have no href, `planned: true` and a “Soon” badge. It is covered by
`admin-navigation.test.ts`.

Admin dashboard components compose shared UI rather than duplicate it:
`features/dashboard/admin-dashboard.tsx` (composition and period filter),
`admin-dashboard-stats.tsx` (the eight supported KPI cards),
`admin-dashboard-sections.tsx` (farmer, livestock, milk, feed and staff panels),
`admin-dashboard-alerts.tsx` (operational alerts, flags and the unavailable recent-activity
panel) and request-scoped `admin-dashboard-loading.tsx` (Suspense skeleton). Dashboard reads
and response normalization live in `features/dashboard/data.ts` and are server-only.

## 8. Showcase

| File                                          | Purpose                                                                                       |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/app/design-system/page.tsx`              | Development-only showcase, returns 404 when `NODE_ENV=production`; not linked from navigation |
| `src/app/design-system/interactive-demos.tsx` | Client demos for Switch, Dialog, DropdownMenu and Pagination                                  |

## 9. Intentionally not implemented in Stage 1

These were candidate components but are not justified yet, or need Stage 2 domain data:

- Toast/toaster system — no reference requirement; an alert pattern already covers inline
  feedback. Needs a provider decision in Stage 2.
- Date picker and date-range picker — requires a calendar dependency decision and
  Bikram Sambat rules.
- Searchable/async select — depends on API endpoints.
- Farmer, farm, animal, staff, breed, feed-product and measurement-unit selectors — these
  are feature components that need real API contracts.
- QR code display — depends on the approved QR payload format.
- Permission-aware action groups — frontend must not fake backend authorization; implement
  with real permission data in Stage 2.
- Chart container — chart library not selected.
- Tabs, popover, image upload/crop — not present in the supplied references or not yet
  required.
