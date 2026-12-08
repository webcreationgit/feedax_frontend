# Design System

All tokens live in `src/app/globals.css` under Tailwind CSS v4's `@theme` block. Use the
generated utilities (`bg-brand-700`, `text-muted`, `border-line`, `shadow-card`, …)
instead of raw hex values, arbitrary spacing or one-off shadows.

## 1. Colour

### 1.1 Brand green

| Token       | Hex       | Typical use                                |
| ----------- | --------- | ------------------------------------------ |
| `brand-50`  | `#ecfdf3` | Active navigation, subtle success surfaces |
| `brand-100` | `#d1fadf` | Avatar background, soft fills              |
| `brand-200` | `#a6f4c5` | Badge borders, selection                   |
| `brand-300` | `#6ce9a6` | Hover borders                              |
| `brand-400` | `#32d583` | Decorative accents                         |
| `brand-500` | `#12b76a` | Active navigation marker, status dots      |
| `brand-600` | `#039855` | Focus rings, links, icons                  |
| `brand-700` | `#027a48` | Primary buttons, solid emphasis            |
| `brand-800` | `#05603a` | Button hover, strong text                  |
| `brand-900` | `#054f31` | Deep contrast only                         |

White text is only used on `brand-700` or darker.

### 1.2 Surfaces and text

| Token         | Hex       | Use                                               |
| ------------- | --------- | ------------------------------------------------- |
| `canvas`      | `#f5f7f8` | Application background, table headers, hover rows |
| `surface`     | `#ffffff` | Cards, sidebar, header, inputs                    |
| `ink`         | `#101828` | Primary text                                      |
| `muted`       | `#667085` | Secondary text, labels, icons                     |
| `subtle`      | `#98a2b3` | Captions, placeholders, disabled text             |
| `line`        | `#e4e7ec` | Dividers and default borders                      |
| `line-strong` | `#d0d5dd` | Input borders                                     |

`cream` remains as an alias of `canvas` for compatibility with the existing landing page.

### 1.3 Feedback

| Meaning     | Tokens                                       | Notes                                    |
| ----------- | -------------------------------------------- | ---------------------------------------- |
| Success     | `brand-50/200/700` or `emerald-*` for badges | Never rely on colour alone; include text |
| Warning     | `warning-50/200/600/700`                     | Amber family                             |
| Danger      | `danger-50/100/200/500/600/700`              | Destructive actions and validation       |
| Information | `info-50/100/200/600/700`                    | Blue family                              |

Tinted statistic tiles use a fixed seven-tone set in `StatCard`: blue, green, violet,
orange, red, amber, slate.

## 2. Typography

- **Latin:** Inter (`--font-inter`).
- **Nepali / Devanagari:** Noto Sans Devanagari (`--font-devanagari`).
- **Stack:** Inter → Noto Sans Devanagari → system sans-serif.
- Nepali is the default document language; both scripts share the same scale.

| Role             | Classes                                             |
| ---------------- | --------------------------------------------------- |
| Page title       | `text-lg sm:text-xl font-bold tracking-tight`       |
| Section title    | `text-sm font-semibold`                             |
| Card title       | `text-sm font-semibold`                             |
| Statistic value  | `text-xl font-bold tracking-tight`                  |
| Body             | `text-sm`                                           |
| Form label       | `text-sm font-medium`                               |
| Helper / caption | `text-xs text-muted`                                |
| Micro label      | `text-[10px] uppercase tracking-[0.16em] font-bold` |

Rules:

- Do not use fixed widths for text containers; Nepali labels are often longer.
- Numeric identifiers and endpoints may use `font-mono`.
- Line height for body copy is `leading-relaxed`.
- Avoid text below 10 px.

## 3. Spacing

Tailwind's 4 px base scale is the single spacing system.

| Use               | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Inline icon gap   | `gap-1.5` / `gap-2`                                              |
| Control padding   | `px-3`, `px-4`                                                   |
| Card padding      | `p-4` (compact stat cards), `p-5` (default)                      |
| Section gap       | `space-y-5` / `space-y-6`                                        |
| Page padding      | `px-4 py-6`, `sm:px-6`, `lg:px-8 lg:py-7`                        |
| Content max width | `max-w-[1400px]` in the app shell; `max-w-6xl` for reading pages |

Never mix `p-6` and `p-5` cards in the same view without a reason.

## 4. Shape and elevation

| Property                     | Token / class                                        |
| ---------------------------- | ---------------------------------------------------- |
| Controls                     | `rounded-lg` (8 px)                                  |
| Cards, dialogs, table frames | `rounded-xl` (12 px)                                 |
| Pills, status dots           | `rounded-full`                                       |
| Card shadow                  | `shadow-card` — `0 1px 2px rgba(16,24,40,.05)`       |
| Overlays                     | `shadow-elevated` — `0 12px 32px rgba(16,24,40,.12)` |

Cards use a 1 px `border-line` and the subtle shadow. Overlays are the only elements with
a strong shadow.

## 5. States

- **Hover:** surface change (`hover:bg-canvas`) or one brand step darker; no size changes.
- **Focus:** `focus-visible:ring-2 ring-brand-600/40` plus offset. Inputs also change border.
- **Disabled:** `opacity-50` (buttons) or `bg-canvas text-subtle` (fields), with
  `pointer-events-none` for buttons and `cursor-not-allowed` for fields.
- **Invalid:** `danger-500` border and `danger-500/20` ring; message via `FormField`.
- **Loading:** `Button loading` shows a spinner and sets `aria-busy`; skeletons use
  `animate-pulse` blocks.
- **Active navigation:** `bg-brand-50`, `text-brand-700`, 4 px (`w-1`) green marker.

Transitions are colour-only and short. All transitions collapse under
`prefers-reduced-motion: reduce`.

## 6. Breakpoints

Tailwind defaults are used unchanged:

| Name  | Min width | Behaviour                                                   |
| ----- | --------- | ----------------------------------------------------------- |
| base  | 0         | Mobile: drawer navigation, stacked cards, scrollable tables |
| `sm`  | 640 px    | Two-column form fields, inline header actions               |
| `md`  | 768 px    | Wider grids                                                 |
| `lg`  | 1024 px   | Persistent 256 px sidebar, drawer hidden                    |
| `xl`  | 1280 px   | Four-column statistic rows                                  |
| `2xl` | 1536 px   | Content remains capped by the page max width                |

## 7. Accessibility rules

- Minimum 44 px touch targets where practical; compact 32–36 px controls are used only in
  dense desktop table rows and remain keyboard reachable.
- Every icon-only control requires a translated `label` / `aria-label`.
- Native form controls are preferred; labels are always associated via `htmlFor`/`id`.
- Required fields use the native `required` attribute plus a visible asterisk.
- Errors are announced with `role="alert"`; colour is never the only signal.
- Dialogs use native `<dialog>` for focus trapping and top-layer rendering.
- Tables use `<caption>`, `<th scope="col">` and `aria-sort` when a direction is set.
- Links are real links; actions are `<button>` elements.

## 8. Bilingual rules

- Shared components never hardcode Nepali or English copy. Text arrives through props.
- Common shell strings live in `src/lib/i18n/dictionaries/{ne,en}.ts`; Nepali defines the
  authoritative key set.
- Buttons, badges and table headers allow wrapping; avoid `truncate` unless the full value
  is available through an accessible name or tooltip.
- Dates in samples use the Gregorian format; Bikram Sambat conversion is an application
  concern for Stage 2, not a presentational one.
