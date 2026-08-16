# AI Study Buddy — Project Guidelines

Always-on engineering rules for this workspace. These apply to every chat request.

## Project Stack
- **Next.js 16** — App Router, `src/` directory, **Turbopack** for dev/build
- **TypeScript** — strict mode; avoid `any` unless genuinely necessary
- **Tailwind CSS v4** — utility-first styling (PostCSS plugin)
- **ESLint 9** (flat config) — run `npm run lint`

> ⚠️ Next.js 16 has breaking changes vs. older versions. Read the relevant docs in `node_modules/next/dist/docs/` before writing Next.js code (see root `AGENTS.md`, which is auto-maintained by `next dev`). Heed deprecation notices.

## Inspection Before Editing
- Understand the existing system before modifying it: architecture, components, APIs, dependencies, styles, routes, DB structures, env config, Git state.
- Use **targeted inspection** — never scan or modify the whole repo for a small task.
- Never assume the project is empty; never recreate something that already exists without a reason.

## Architecture
- Keep separation of concerns: `UI → Feature Logic → Service → API → Database`. No DB/business logic inside components.
- Server Components by default; add `"use client"` only where interactivity requires it.
- Prefer modular, reusable components with clear interfaces; minimal coupling; no circular dependencies; no giant components.
- AI features MUST use the provider abstraction (see the `ai-provider` skill): `Feature → AI Service → Provider Adapter → Model`. Initial provider: **Google Gemini**.

## Code Style
- Strong TypeScript typing, descriptive names, no magic numbers, no duplicated logic.
- Follow the existing patterns under `src/`.

## Styling & UI
- Tailwind utilities; maintain a consistent spacing, typography, radius, shadow, and color system.
- Premium, clean, consistent UI. Avoid visual chaos and excessive gradients/glassmorphism/animations; animations should communicate state.
- Responsive on mobile → tablet → laptop → desktop.
- Accessible: semantic HTML, labels, focus states, keyboard navigation, sufficient contrast.

## Security
- Never place secrets in client components. Keys are server-only env vars — never `NEXT_PUBLIC_` for secrets.
- Validate all inputs; enforce authorization on API routes; avoid data over-exposure and injection risks.
- Never commit `.env`, `.env.local`, API keys, or secrets (all ignored via `.gitignore` — verify with `git status` before committing).

## Performance
- Prefer Server Components, lazy loading, minimal client JS, caching where appropriate, and efficient AI calls.
- Ask "do we actually need this?" before adding anything heavy.

## Dependencies
- Before installing a package: check for existing equivalents, built-in Next.js/React solutions, and genuine necessity; explain why it's needed.

## Build, Test, Verify
- After meaningful implementation, run `npm run lint` and `npm run build`.
- Verify browser behavior, console errors, broken routes, responsive behavior, and loading/error states.
- Never claim something works unless verified — state how it was verified; if untestable, say so. Never fake AI responses.

## Git Safety
- Check `git status` before major changes; review `git diff`/`git status` before committing; verify no secrets and no unrelated files; use clear commit messages.
- NEVER force push, reset history, delete `.git`, change the remote, or push automatically without explicit authorization.
- No destructive actions (file deletion, data-destroying migrations, auth changes, deploys, exposing anything publicly, adding expensive services) without approval.

## Reporting
- Communicate with **PLAN → COMPLETED → VERIFIED → ISSUES → NEXT** without unnecessary technical detail.
