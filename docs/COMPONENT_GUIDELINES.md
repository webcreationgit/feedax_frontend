# Component Guidelines

## 1. Before creating anything

1. Search `src/components/ui` and `src/components/layout` for an existing component.
2. Check whether a variant or prop can cover the new case.
3. Check whether the new behaviour is genuinely shared across at least two modules.
4. Only then create a component, and add it to `COMPONENT_INVENTORY.md`.

Do not create a second Button, Input, Dialog, Card or Badge implementation. Do not create
page-specific wrappers around shared components just to rename props.

## 2. Naming and file conventions

- One component family per kebab-case file: `status-badge.tsx`, `form-field.tsx`.
- Export named components (`export function Button`), not default exports.
- Export prop types when callers need them; keep internal helpers private.
- Subcomponents of one family live in the same file (`CardHeader`, `CardTitle`, …).
- Do not create empty folders or barrel files that hide dependencies.
- Feature code belongs in `src/features/<feature>`; only reusable presentation belongs in
  `src/components`.

## 3. Server vs. client

- Default to Server Components. Add `"use client"` only when the component needs state,
  effects, event handlers or browser APIs.
- Current client components: `Dialog`, `DropdownMenu`, `Pagination`, `PasswordInput`,
  `Switch`, `SidebarNav`, `DashboardShell`, `LanguageSwitcher`, plus the showcase demos.
- Keep client boundaries small. Pass server-rendered `children` into client shells rather
  than converting whole page trees.
- Do not add `useEffect` to synchronise derived state. Derive it during render, or lift the
  event to the interaction that causes it. (The repository's ESLint rule rejects setState
  inside effects.)
- Presentational components should not fetch data, call the API or read auth state.

## 4. TypeScript

- `strict` mode is on. Never use `any`; use generics, unions or `unknown` with narrowing.
- Use `ComponentProps<"button">` (and friends) instead of re-declaring native props.
- `DataTable` is generic: type columns as `DataTableColumn<Row>` so cells are checked.
- Required accessible names are required props (`IconButton.label`, `Progress.label`,
  `DataTable.caption`, `Pagination.ariaLabel`).
- No non-null assertions to silence the compiler. Handle `null` explicitly.

## 5. Styling

- Use design tokens from `globals.css`: brand/semantic colours, `canvas`, `surface`, `ink`,
  `muted`, `subtle`, `line`, `shadow-card`, `shadow-elevated`.
- No raw hex values, no arbitrary shadows, no one-off radii.
- Use `cn()` for conditional classes. Do not build class strings by concatenation.
- Keep one spacing rhythm: `p-5` cards, `p-4` statistic cards, `gap-4` form grids.
- Do not use `!important` or `!` variants to win specificity battles; fix the component API.
- Use `size-*` utilities for square icons and icon buttons.

## 6. Accessibility

- Semantic HTML first: `button`, `a`, `label`, `table`, `fieldset`, `dialog`.
- Every interactive element has a visible focus style; do not remove outlines without a
  replacement ring.
- Icon-only controls always receive a translated `label`.
- Form controls are associated with labels (`htmlFor`/`id`); errors use `role="alert"`.
- Required fields set the native `required` attribute as well as the visual asterisk.
- Do not use colour as the only indicator of status; pair it with text or an icon.
- Test at 200% zoom and with keyboard-only navigation when adding a component.

## 7. Bilingual content

- Never hardcode Nepali or English copy inside a shared component. Accept strings through
  props (`label`, `title`, `description`, `closeLabel`, …).
- Shell copy belongs in `src/lib/i18n/dictionaries/ne.ts` (authoritative keys) and `en.ts`.
- Add a key to both dictionaries in the same change. The `TranslationKey` type will fail
  the build if the English file is missing a key.
- Do not set fixed widths on text containers. Nepali strings commonly run 20–40% longer.
- Do not translate proper nouns, farmer names, product names or free-text notes.

## 8. Security boundaries

- Presentational components never check permissions. Backend authorization is authoritative.
- Never store tokens or secrets in component state or props.
- Do not render untrusted HTML (`dangerouslySetInnerHTML` is forbidden in shared UI).
- Do not fabricate authentication or API calls in preview pages.
- Sample data must be labelled as sample and must not resemble a connected backend.

## 9. Change discipline

- Adding a variant is preferred over adding a component.
- Adding a prop is preferred over cloning a component.
- Removing a prop or variant requires updating every call site and the inventory.
- Keep the showcase (`/design-system`) in sync with every new component or variant.
- Run `npx tsc --noEmit`, `npm run lint` and `npm run build` before declaring the change
  complete.
