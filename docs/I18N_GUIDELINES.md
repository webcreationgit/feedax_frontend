# Internationalisation Guidelines

## 1. Structure

- `src/lib/i18n/dictionaries/ne.ts` — Nepali, authoritative key set.
- `src/lib/i18n/dictionaries/en.ts` — English; must contain every Nepali key.
- `src/lib/i18n/index.ts` — `Dictionary` and `TranslationKey` types.
- `src/lib/i18n/provider.tsx` — active locale, persistence and `t()`.
- `src/lib/i18n/format.ts` — numbers, timestamps and business dates.
- `src/hooks/use-translation.ts` — client access to the language context.

Nepali is the default and the source of truth for keys. Missing English keys fail
type-checking because the dictionary is typed against the Nepali object.

## 2. Language state

- The chosen locale is stored in `localStorage` under `feedax.locale`.
- It is shared across tabs with a storage event and applied after hydration.
- The server renders Nepali first; the stored preference is applied immediately after
  hydration. This avoids a hydration mismatch but can briefly show Nepali.
- There is no locale URL segment. If SEO or shareable localized URLs become required, a
  routing-level decision is needed; do not duplicate pages.

## 3. Rules

- Never hardcode Nepali or English user-facing copy in a shared component. Accept text
  through props or a translation key.
- Add keys to `ne.ts` first, then `en.ts` in the same change.
- Do not translate farmer names, product names, brand names or free-text notes.
- Prefer short, stable keys (`errors.notFound.title`) over sentence keys.
- Provide space for longer Nepali labels; avoid fixed widths and unnecessary truncation.
- Buttons and navigation must wrap rather than clip.
- Use semantic HTML so screen readers switch pronunciation with `lang`.
- Set `lang` on language buttons; the document language is updated by the provider.
- Error messages are translated at the page boundary, not returned from the API.

## 4. Formatting

`formatNumber`, `formatDateTime` and `formatBusinessDate` use `ne-NP` / `en-GB`.

- Business dates stored as `YYYY-MM-DD` are formatted in UTC so the calendar day never
  shifts.
- Timestamps are displayed in the user's local timezone unless a business rule says
  otherwise.
- Bikram Sambat display is **not implemented**. Converting business dates requires an
  application-layer decision and an approved conversion table/library. Do not guess.
- Currency, decimals and percentages must specify their options at the call site.

## 5. Forms and validation

- Labels, hints and validation messages use keys.
- Backend validation messages are translated through the frontend's field/error mapping;
  do not display raw English backend messages in Nepali UI.
- Required fields use a visible asterisk and the native `required` attribute.
- Dates use Gregorian storage; display conversion is separate.

## 6. Notifications and emails

- Backend notifications are language-aware and store the language used.
- The frontend renders the provided localized content; it does not translate free text.
- Notification preference labels use frontend keys.

## 7. Current gaps

- No pluralization or ICU message format; add only when a real string needs it.
- No right-to-left support (not required for Nepali/English).
- No automated missing-key or untranslated-string test; the typed dictionary catches
  missing English keys but not hardcoded strings.
- No server-side locale negotiation; this is a future decision.
