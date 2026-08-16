---
description: "One-time AI Study Buddy inspection & architecture-roadmap mission: audit the existing project, propose architecture (folders, routes, components, AI, database, auth), build a phased roadmap, and recommend the exact first milestone — then STOP. Do NOT build anything."
name: "Inspect & Architecture Roadmap"
argument-hint: "Run the project inspection and architecture roadmap"
tools: [read, search, execute]
---

# AI Study Buddy — Inspection & Architecture Roadmap

## Mission
INSPECT → UNDERSTAND → AUDIT → ARCHITECTURE → ROADMAP → **STOP**

## Hard Rules
- DO NOT build the application during this mission.
- DO NOT create unnecessary files.
- DO NOT install unnecessary packages.
- DO NOT connect APIs yet.
- DO NOT configure a database yet.
- DO NOT modify unrelated projects.
- DO NOT commit secrets.
- DO NOT push to GitHub.
- When finished, **STOP** and wait for explicit approval before any implementation.

## Step 1 — Inspect & Understand
- Map the current project structure (all files, `src/`, configs).
- Identify the technology stack and exact versions (`package.json`, lockfile).
- Document existing functionality and routes.
- Identify reusable code and existing dependencies.

## Step 2 — Audit
- **Technical problems:** architecture issues, code smells, build warnings/errors.
- **Security risks:** exposed keys, unvalidated inputs, missing authorization, data exposure.
- **Performance risks:** client JS weight, missing caching, inefficient patterns.

## Step 3 — Architecture Proposal
- Proposed folder architecture.
- Route architecture (App Router).
- Component architecture.
- AI architecture — follow the `ai-provider` skill: provider abstraction, initial provider **Google Gemini**, server-side key protection, streaming, error/retry handling.
- Future database architecture (when and why — do not configure it now).
- Authentication architecture (when and why — do not implement it now).
- Testing strategy.

## Step 4 — Roadmap
- Implementation phases (ordered, incremental; each phase runnable and verifiable).
- Risks and recommendations.
- Exact first implementation milestone — the smallest valuable slice that can be built and verified.

## Output Format
Report with **PLAN → COMPLETED → VERIFIED → ISSUES → NEXT**, ending with the exact first milestone. Then **STOP** and wait for approval.
