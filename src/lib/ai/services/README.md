# AI Services

Feature-level AI services. Each service owns the **domain logic** for one
feature (prompts, history handling, DTOs) and depends only on the
provider-agnostic `AIClient` — never on provider SDKs or configuration.

Implemented:

- `tutor.ts` — AI Study Buddy tutor chat (streaming + non-streaming; optional
  reference-material `context` folded into the system prompt for "Chat with Notes")
- `quiz.ts` — AI quiz generator (structured output via `generateStructured`)
- `study-notes.ts` — notes & flashcards generator (structured output via `generateStructured`)
- `explainer.ts` — concept explanations (structured output via `generateStructured`)

Planned:

- `summarizer.ts` — study-note summaries

## Rules

- Services depend on `@/lib/ai/client` (the provider-agnostic `AIClient`),
  never on provider SDKs directly.
- Services contain domain logic (prompts, schemas, business rules) but no
  provider-specific API calls.
- Provider + model selection stays in configuration (`@/lib/ai/config`).
- Route handlers wire the active adapter into the client, then the service —
  they never call providers directly.