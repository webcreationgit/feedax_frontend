# UI Reference Analysis

**Project:** FEEDAX – MERO KISAN
**Stage:** 1 — Design system and reusable components
**Reference source:** three administrator dashboard screenshots supplied for this stage
(overview dashboard, data table screen, business details form screen)

## 1. What the references show

The reference is a Nepali point-of-sale administration product. It is used here only
for visual direction — spacing, structure and component treatment — not for content,
branding or business behaviour.

### 1.1 Reference A — dashboard overview

- Fixed white left sidebar, roughly 235–260 px wide, with a two-tone wordmark at the top.
- Sidebar navigation: icon + label rows, some rows collapsible with a chevron.
- Active row: pale green block spanning the sidebar width, green label and icon, and a
  short green vertical marker on the left edge.
- Sidebar footer: compact user card with avatar, name, plan label and a chevron.
- Top bar: white, borderless-looking, hamburger control on the left; on the right a solid
  green primary button, an outlined secondary button, a notification bell with a red
  count badge, a help icon and a circular avatar.
- Page body: light grey canvas. A white title strip with two tabs and a date-range
  control; below it a red error alert with a retry button.
- Statistics: 8 white cards in two rows of four. Each has a rounded tinted icon tile on
  the left, a coloured label and a large value. Accent colours differ per card
  (blue, green, purple, orange, red, yellow).
- Content cards: white, small radius, thin border, almost no shadow. Card headers have a
  title on the left and a green "View All" link on the right.
- Empty states: centred pale illustration, small grey label ("No data yet").

### 1.2 Reference B — data table

- White page title strip with a bold heading.
- Toolbar: solid green "New" button with a dropdown caret, a red icon button, and a search
  field aligned to the right.
- Table: light grey header row, sortable columns with up/down chevrons, generous row
  height, no zebra striping, thin horizontal dividers only.
- Status badges: pale green background, green text and a thin green border.
- Row actions: compact solid green edit button and solid red delete button.
- Pagination: page number in a pale green square, per-page select at the far right.

### 1.3 Reference C — business details form

- Back arrow + page title in a white strip.
- Settings sidebar with the same active treatment as the dashboard.
- Upload control: dashed square with a plus sign and "Upload".
- Two-column form grid with labels above controls; required fields marked with a red
  asterisk; native-looking select controls with chevrons.
- Primary update button pinned to the bottom-right of the form area.

## 2. Common patterns across references

1. **Neutral shell, colourful content.** White surfaces, grey canvas, almost no shadow.
2. **One green accent** for actions, active navigation and success states.
3. **Compact density.** 14 px body/labels, 8–10 px radii, 16–20 px card padding.
4. **Icon-led navigation** with collapsible groups and a persistent footer identity.
5. **Tinted icon tiles** on statistic cards rather than coloured card backgrounds.
6. **Table-first administration** with toolbar, sorting, status badges and row actions.
7. **Clear form grouping** into sections with a single primary action per screen.

## 3. Design decisions adopted for FEEDAX

| Reference trait         | FEEDAX decision                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Bright green accent     | Brand green scale anchored on `brand-700` (`#027a48`) for accessible white-on-green buttons; lighter greens reserved for tints and navigation |
| Two-tone wordmark       | Existing FEEDAX leaf glyph + wordmark retained; reference branding is not copied                                                              |
| 235 px sidebar          | 256 px (`w-64`) sidebar with the same active-bar treatment                                                                                    |
| Dense typography        | 14 px body, 12–13 px labels, 18–20 px page titles, 24 px bold values                                                                          |
| Tinted statistic cards  | `StatCard` with seven fixed tones (blue, green, violet, orange, red, amber, slate)                                                            |
| Native selects          | Native `<select>` retained for reliability, with a shared chevron and field styles                                                            |
| Table sort chevrons     | Static direction indicators driven by the page; no fake client sorting                                                                        |
| User card               | Placeholder identity in the shell, explicitly labelled as a preview until authentication lands                                                |
| Top-bar POS/KDS buttons | Not copied; the header exposes a generic action slot instead                                                                                  |

## 4. Conflicts and resolutions

- **Green shade.** The reference green is brighter than a WCAG-safe white-text button.
  FEEDAX uses the brighter greens for tinted surfaces and a darker green for solid
  actions. This keeps the look while meeting contrast requirements.
- **Border radius.** The reference mixes pill-ish controls and small card radii. FEEDAX
  standardises on `rounded-lg` (8 px) for controls and `rounded-xl` (12 px) for cards.
- **Density vs. Nepali text.** The reference is compact and English-only. FEEDAX keeps
  the density but avoids fixed widths, truncates only where a tooltip or accessible name
  exists, and allows controls to grow when Nepali labels are longer.
- **Coloured labels.** Reference statistic labels use card-specific colours. FEADEX keeps
  this for recognition, but the value and any critical state always remain high-contrast
  ink text.

## 5. Uncertainties

- Hover, focus and pressed states are not visible in static screenshots. Accessible,
  token-based states were designed instead.
- Mobile behaviour is not visible. The shell uses a native-dialog drawer below `lg`;
  tablet behaviour is inferred.
- The exact font of the reference is unknown. Inter (Latin) and Noto Sans Devanagari
  (Nepali) are used, matching the existing project setup.
- Dark mode is not shown and is not implemented.
- Table sorting and filtering behaviour is not visible. Stage 1 provides the visual
  language; data behaviour belongs to Stage 2.

## 6. Adaptations intentionally not carried over

- POS, KDS, kitchen, dish, table and restaurant-specific navigation and content.
- The red error banner as a permanent dashboard element; FEADEX uses `Alert` only when
  there is a real error.
- Notification counts and user identities from the reference; FEADEX shows no fake data.
- Windows activation watermark and browser chrome visible in the screenshots.
