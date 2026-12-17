# Rendering Strategy

## 1. Defaults

- Server Components are the default.
- Static rendering is used for public, non-user-specific content.
- Dynamic rendering is used only when a route reads cookies, headers or private API data.
- `force-dynamic` is not used globally.
- Private records must never enter a shared cache.

`next.config.ts` has Cache Components enabled. Segment config such as `dynamic` and
`runtime` is not used because it conflicts with Cache Components. Routes that must finish
auth checks before rendering set `instant = false` instead. Any future use of `"use cache"`
must be justified and must not include farmer, farm, animal, health, milk or consent data.

## 2. Route strategy

| Route                 | Current rendering                         | Notes                                                                          |
| --------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ |
| `/`                   | Static                                    | Revalidate only for approved public content                                    |
| `/login`              | Request-time server wrapper + client form | Redirects authenticated users; safe `next` handling                            |
| `/dashboard`          | Request-time session guard                | `instant = false`; 307 from proxy when the cookie is absent                    |
| `/admin`              | Request-time session + admin role guard   | Dashboard streamed behind `AdminDashboardLoading`; reports/flag reads no-store |
| `/admin/farmers`      | Request-time session + admin role guard   | Server-side search/filter/pagination; private reads no-store                   |
| `/admin/farms`        | Request-time session + admin role guard   | Server-side search/filter/pagination; private reads no-store                   |
| `/admin/staff`        | Request-time session + admin role guard   | Server-side search/filter/pagination; private reads no-store                   |
| `/admin/users`        | Request-time session + admin role guard   | Server-side search/filter/pagination; private reads no-store                   |
| `/admin/data-quality` | Request-time session + admin role guard   | Open-flag queue by default; private reads no-store                             |
| `/staff`              | Request-time session + staff role guard   | Dashboard streamed in Suspense; Laravel re-authorizes                          |
| `/farmer`             | Request-time session + farmer role guard  | Own-profile dashboard streamed in Suspense; no-store reads                     |
| `/forbidden`          | Static message                            | Linked from role-denied guards                                                 |
| `/unauthorized`       | Static message                            | Linked from expired-session redirects                                          |
| `/api/auth/*`         | Route Handler, request-time               | Never cached; reads/writes HttpOnly cookies                                    |
| `/design-system`      | Static in dev; 404 in production          | Removed or kept dev-only                                                       |
| Future detail pages   | Request-time or per-request               | Never shared-cached                                                            |

## 3. Why authenticated pages are request-time

Reading the session cookie in a layout or page opts the route into request-time rendering.
That is required for private data and is preferable to shipping personalized HTML through
a CDN. The static shell may still stream first; private sections should be wrapped in
`<Suspense>` with skeletons.

All four guarded layouts set `instant = false` so the session check can block before the
private shell renders. `/login` does the same so it can redirect an already-authenticated
user safely. The proxy performs only an optimistic cookie-presence check; the layout and
Laravel remain authoritative.

## 4. Loading and streaming

- `app/loading.tsx` provides a root skeleton.
- Each role route has `loading.tsx` so the shell stays interactive during navigation.
- `PageLoading` announces a status message to screen readers and renders skeleton cards.
- Independent dashboard sections use `<Suspense>` so one slow API call does not block the
  whole page. `/admin` uses a representative dashboard skeleton while the server read resolves.
- Do not fetch private data in a layout without a Suspense boundary; this is especially
  important with Cache Components.

## 5. Caching rules

| Data                                        | Cache policy                                               |
| ------------------------------------------- | ---------------------------------------------------------- |
| Public landing copy                         | Static                                                     |
| Design tokens/components                    | Build-time                                                 |
| Health endpoint used in preview             | Request-time, `no-store`                                   |
| Session/user profile                        | Request-time, private, no shared cache                     |
| Farmer/farm/animal/health/feed/milk records | Request-time, private, no store                            |
| Reports/exports                             | Request-time, private, no store; downloads are short-lived |

The existing browser API client defaults to `cache: "no-store"`. The Phase 2 server client
must use the same default and explicitly opt into caching only for public reference data
(regions, breeds, units) after review.

## 6. API request caching

- Authorization headers make responses user-specific; never cache them in a shared layer.
- Use `revalidatePath`/`revalidateTag` only after a successful mutation of the same data.
- Do not cache error responses.
- Never log private response bodies.

## 7. Metadata

- Root layout defines the application title template and description.
- Pages set their own titles as they are implemented.
- The design-system page sets `robots: noindex, nofollow` and returns 404 in production.
- The login, forbidden and unauthorized pages are noindex.
- All four guarded layouts set `robots: noindex, nofollow`; `/admin` also sets it on the page.

## 8. Verification

- `next build` succeeds without dynamic/static misuse warnings.
- Production smoke checks confirm the dev showcase is 404.
- Development smoke checks confirm app routes redirect with a real 307 when no session
  cookie is present, and auth API routes respond without caching.
- Live login confirms authenticated HTML is request-time and not shared-cached.
- A role mismatch currently renders a 200 response that meta-refreshes to `/forbidden`
  under Cache Components; the private page content is not rendered. Revisit if a strict
  HTTP redirect is required.
