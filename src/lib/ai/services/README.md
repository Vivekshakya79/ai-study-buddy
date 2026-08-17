# AI Services

This directory will contain **feature-level AI services** (Milestone 4+), e.g.:

- `tutor.ts` — AI Study Buddy tutor chat
- `explainer.ts` — concept explanations
- `quiz.ts` — quiz generation
- `summarizer.ts` — study-note summaries

## Rules

- Services depend on `@/lib/ai/client` (the provider-agnostic `AIClient`),
  never on provider SDKs directly.
- Services contain domain logic (prompts, schemas, business rules) but no
  provider-specific API calls.
- Provider + model selection stays in configuration (`@/lib/ai/config`).