# Frontend Skill Usage

## 1. Discovery

The session preloads one skill: `flutter` (not relevant to a Next.js web frontend).

Project-level skills found:

| Skill                     | Location                  | Relevance                               |
| ------------------------- | ------------------------- | --------------------------------------- |
| `laravel-best-practices`  | `.agents/skills/`         | Backend only                            |
| `laravel-security`        | `.agents/skills/`         | Backend only                            |
| `laravel-specialist`      | `.agents/skills/`         | Backend only                            |
| `laravel-tdd`             | `.agents/skills/`         | Backend only                            |
| `tailwindcss-development` | `backend/.claude/skills/` | **Used** — Tailwind v4 conventions      |
| `testing-best-practices`  | `backend/.claude/skills/` | **Read** — principles adapted to Vitest |
| `infer-conventions`       | `backend/.claude/skills/` | Not used (explicit-invocation only)     |
| `deploying-to-cloud`      | `backend/.claude/skills/` | Not relevant yet                        |

No Next.js, React, TypeScript, frontend-security or component-testing skill is installed.
Unvetted community skills were not installed. If the project wants dedicated Next.js and
security skills, they should be reviewed and approved before installation.

## 2. Instructions actually read

- `tailwindcss-development/SKILL.md` — applied v4 CSS-first tokens, `gap` over margins,
  avoiding deprecated utilities, and reuse of existing component classes.
- `testing-best-practices/SKILL.md` — Laravel/PHPUnit-specific. Its test-design principles
  (test behavior, cover changed decisions, smallest relevant suite, no unapproved test
  dependencies) were applied to the new Vitest suite.
- `laravel-best-practices/SKILL.md` — reviewed for API-contract context; no backend code
  was changed.
- Next.js 16 bundled docs read before coding:
  - layouts and pages,
  - route groups,
  - `loading.js`,
  - `error.js` (including `retry`),
  - `next.config` headers,
  - Content Security Policy.

## 3. Where each skill was applied

| Skill / doc              | Application                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------- |
| Tailwind skill           | Shell layout classes, skeletons, boundary pages; reused tokens instead of raw colours |
| Testing skill principles | Vitest setup, behavior-focused tests, cleanup between tests                           |
| Next layouts/pages       | Public and role route groups, layout nesting                                          |
| Next loading/error       | `PageLoading`, `RouteError`, per-role boundaries                                      |
| Next headers/CSP         | `next.config.ts` security headers and baseline CSP                                    |

## 4. Conflicts and resolutions

1. **Testing skill targets PHPUnit.** The project has no frontend test stack; Vitest +
   Testing Library was selected and configured, keeping the skill's test-value principles.
2. **Next 16 renamed middleware to Proxy.** The bundled docs describe `proxy.ts`. Phase 1
   added no proxy; Phase 2 implements the optimistic cookie guard in `src/proxy.ts` using
   the Next 16 convention.
3. **CSP nonce guidance requires dynamic rendering.** Phase 1 keeps a static baseline CSP
   with `'unsafe-inline'` and defers nonce hardening to Phase 14.
4. **Design-system skill absent.** Stage 1 guidelines (`COMPONENT_GUIDELINES.md`) were used
   as the frontend design-system authority.

## 5. Not claimed

No skill was used to implement backend behavior, deployment or Laravel code in this phase.
