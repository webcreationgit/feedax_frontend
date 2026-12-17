# Testing Guidelines

## 1. Stack

| Tool                  | Purpose               |
| --------------------- | --------------------- |
| Vitest 5              | Unit/component runner |
| jsdom                 | DOM environment       |
| Testing Library React | Component behavior    |
| jest-dom              | DOM assertions        |
| Playwright            | Browser E2E           |
| Prettier              | Formatting check      |

Playwright uses Chromium for public navigation, loading/error boundaries and language
switching. Accessibility automation (axe) is not installed yet. Authenticated journeys,
including the Phase 3 dashboards, still need browser E2E coverage; they were verified over
HTTP with temporary data instead.

## 2. Commands

```bash
cd frontend
npm test              # single run
npm run test:watch    # watch mode
npm run test:e2e      # Playwright browser tests
npx tsc --noEmit      # type check
npm run lint          # ESLint
npm run format:check  # Prettier check
npm run build         # production build
```

A phase is not complete until all five relevant checks pass.

## 3. Test placement

- Co-locate unit/component tests with the source: `button.test.tsx`.
- Feature tests live beside feature code: `features/navigation/role-navigation.test.ts`.
- Integration tests for forms/API mapping live in the feature folder.
- E2E tests live in `tests/e2e` and use accessible roles/text rather than CSS selectors.
- The dev-only boundary probes live under `src/app/design-system/boundaries`; they return
  404 in production and must not be linked from product navigation.
- Do not test implementation details or Tailwind class names; test behavior and
  accessible output.

## 4. What to test

- Decisions: branches, validation, permission-shaped UI, formatting and calculations.
- Failure modes: 401/403/404/422/429/500, network failure, duplicate submit.
- Accessibility: accessible names, labels, focus, keyboard paths.
- Bilingual behavior: longer Nepali labels, language switch, formatting.
- Security: no token in client state, no HTML injection, redirects restricted to internal
  paths.
- Do not test framework or library behavior.

## 5. Current unit/component tests

| File                                              | Tests                                                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `lib/i18n/format.test.ts`                         | Number formatting, timestamp formatting, invalid input, timezone-safe business date                                    |
| `features/navigation/role-navigation.test.ts`     | Role overview links, workspace preview, no cross-role links                                                            |
| `features/navigation/admin-navigation.test.ts`    | Admin sections, no workspace link, planned previews, permission filtering, breadcrumb resolution, super-admin fallback |
| `components/layout/sidebar-nav.test.ts`           | Exact overview active state, nested route active state                                                                 |
| `components/layout/sidebar-nav-ui.test.tsx`       | Planned badge, active state and collapsed icon-only accessibility                                                      |
| `components/layout/header-notifications.test.tsx` | Real notification preview and unavailable state                                                                        |
| `components/layout/profile-menu.test.tsx`         | Disabled account entries and available logout                                                                          |
| `components/ui/stat-card.test.tsx`                | Card loading state and `aria-busy`                                                                                     |
| `components/ui/avatar.test.tsx`                   | Latin and Devanagari initials, accessible label                                                                        |
| `components/ui/button.test.tsx`                   | Click handling, loading lock and `aria-busy`                                                                           |
| `features/dashboard/period.test.ts`               | Nepal business date, custom windows and supported dashboard range normalization                                        |
| `features/dashboard/summary.test.ts`              | Farmer totals and unavailable/zero aggregation behavior                                                                |

**Result:** 17 files, 57 unit/component tests passing. Testing Library cleanup runs after
each test.

Playwright E2E coverage:

| File                           | Tests                                                                |
| ------------------------------ | -------------------------------------------------------------------- |
| `tests/e2e/navigation.spec.ts` | Header/hero sign-in, logo, app-route redirects, 404 recovery links   |
| `tests/e2e/boundaries.spec.ts` | Root loading fallback while streaming, root error state and retry    |
| `tests/e2e/language.spec.ts`   | Nepali default, English switch, reload persistence, auth-page switch |

`playwright.config.ts` reuses a running dev server or starts one. The suite currently
uses Chromium and does not require Laravel for these public/auth-shell checks.

## 6. Mocking

- Mock `fetch` at the service boundary, not inside components.
- Never call the real Laravel API from automated tests.
- Use deterministic dates and avoid timezone-dependent assertions.
- Prefer accessible queries (`getByRole`, `getByLabelText`) over test IDs.
- Do not weaken assertions to make a test pass; fix the component.

## 7. Phase gates

| Phase | Minimum verification                                                             |
| ----- | -------------------------------------------------------------------------------- |
| 1     | Tests, tsc, lint, format, build, route/header smoke check                        |
| 2     | Login/logout/session tests, 401/403 behavior, E2E login journey                  |
| 3–13  | Feature tests for forms, tables, filters, empty/error states; API contract tests |
| 14    | Full regression, accessibility automation, security review, production build     |

Backend tests remain separate (`cd backend && php artisan test`); frontend tests do not
replace them.

## 8. Known limitations

- No coverage threshold; tests target decisions, not a percentage.
- No visual regression testing.
- No automated accessibility audit yet.
- Authenticated navigation, login submission, the three role dashboards and the admin
  directory filters/pagination have no browser E2E yet.
- Dashboard smoke checks used temporary live API records, not fixtures; those records and
  accounts were removed after verification.
- E2E boundary probes are deterministic fixtures, not production data or routes.
- jsdom does not implement layout; responsive behavior needs manual/browser review.
