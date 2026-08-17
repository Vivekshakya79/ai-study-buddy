---
name: ai-provider
description: 'Implement AI features for AI Study Buddy through a provider-agnostic abstraction (initial provider: Google Gemini; extensible to OpenAI, Anthropic, DeepSeek, OpenRouter, or local models). Use when adding AI features (AI tutor, doubt solver, image question solver, quiz/notes/flashcard generation, study planner), integrating a new provider, streaming responses, structured AI output, multimodal/image input, or handling AI errors, retries, and rate limits. Server-side only — never expose API keys to the client.'
---

# AI Provider Abstraction (AI Study Buddy)

## Goal
Let every AI feature depend on a stable internal interface rather than any single vendor SDK, so providers can be added or swapped (Gemini → OpenAI → DeepSeek → Anthropic → OpenRouter → local) **without rewriting application features**.

## Architecture

```
Feature (UI / Route Handler / Server Action)
        ↓
AI Service (domain logic, typed DTOs)      src/lib/ai/services/
        ↓
AI Client (streaming, retries, errors)     src/lib/ai/client/
        ↓
Provider Adapter (implements interface)    src/lib/ai/providers/
        ↓
Provider SDK / HTTP API (gemini, deepseek, openrouter, ...)
```

## Canonical Folder Layout

```
src/lib/ai/
├── types/            # shared interfaces (AIMessage, AIRequest, AIResponse, ...)
├── errors/           # AIError + retryable/rate-limit detection
├── config/           # env-driven provider/model configuration
├── validation/       # zod schemas for the AI API boundary
├── registry.ts       # provider id → adapter factory (lazy dynamic imports)
├── client/           # generic client: generate / stream / generateStructured
├── logger.ts         # privacy-safe structured AI event logging
├── providers/
│   ├── http/openai-compatible.ts  # shared OpenAI-compatible HTTP adapter (no SDK)
│   ├── gemini/       # Google Gemini (uses @google/genai — the ONLY module that imports it)
│   ├── deepseek/     # DeepSeek (OpenAI-compatible HTTP, no Google SDK)
│   ├── openrouter/   # OpenRouter (OpenAI-compatible HTTP, no Google SDK)
│   ├── mock.ts       # deterministic test double (never registered in production)
│   ├── openai/       # future
│   ├── anthropic/    # future
│   └── local/        # future — Ollama / vLLM (OpenAI-compatible)
└── services/
    ├── tutor.ts      # domain services wrap the client with typed IO
    ├── quiz.ts
    ├── flashcards.ts
    └── ...           # one file per AI feature
```

## Core Interfaces (`src/lib/ai/types/`)

```ts
export const AI_PROVIDER_IDS = [
  "gemini", "deepseek", "openrouter",
  "openai", "anthropic", "local", "mock",
] as const;
export type AIProviderId = (typeof AI_PROVIDER_IDS)[number];

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type AIContentPart =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif" };

export interface AIRequest {
  model?: string;            // falls back to configured default
  systemPrompt?: string;
  messages: AIMessage[] | AIContentPart[][];
  temperature?: number;
  maxOutputTokens?: number;
  responseSchema?: unknown;  // JSON Schema (from zod) for structured output
}

export interface AIStreamChunk {
  delta: string;
  done?: boolean;
}

export interface AIResponse {
  text: string;
  model: string;
  usage?: { inputTokens?: number; outputTokens?: number };
}

export interface AIProviderAdapter {
  readonly id: AIProviderId;
  generate(request: AIRequest, options?: { signal?: AbortSignal }): Promise<AIResponse>;
  stream(request: AIRequest, options?: { signal?: AbortSignal }): AsyncIterable<AIStreamChunk>;
}
```

**Rule:** Features and services import ONLY from `types/`, `client/`, and `registry.ts`. Vendor SDK types must never leak past an adapter.

## Provider Adapters
- Each adapter maps the vendor SDK/API to the internal interfaces above.
- Adapters are the ONLY files that import provider SDKs.
- One adapter per provider, in its own folder, created via a factory registered in `registry.ts`.
- **Gemini** uses `@google/genai` — imported ONLY inside `providers/gemini/`.
- **DeepSeek** and **OpenRouter** use the shared OpenAI-compatible HTTP adapter (`providers/http/openai-compatible.ts`) — plain `fetch`, no SDK, no dependency on Google's SDK.
- `generateStructured` lives on the **client** (zod → JSON Schema via `z.toJSONSchema`, parse + validate, retry once), not on adapters.

## Model Configuration
- Configured via env vars, never hard-coded:
  - `AI_PROVIDER` — active provider (default `gemini`)
  - `AI_DEFAULT_MODEL` — model used when a request omits `model`
  - `GEMINI_API_KEY` / `DEEPSEEK_API_KEY` / `OPENROUTER_API_KEY` — server-only keys
  - `AI_MAX_RETRIES`, `AI_TIMEOUT_MS`, `AI_TEMPERATURE`, `AI_MAX_OUTPUT_TOKENS` — client behavior
- Per-provider default models live in `config/` (`DEFAULT_MODELS`).
- Sane per-request defaults: `temperature`, `maxOutputTokens`.

## Streaming
- **Server:** adapters expose `AsyncIterable<AIStreamChunk>`; the client wraps it in a `ReadableStream` and a Next.js Route Handler streams it (e.g., `src/app/api/ai/chat/route.ts`, `runtime = "nodejs"`, `dynamic = "force-dynamic"`).
- **Client:** consume with `fetch` + `response.body.getReader()`, rendering incremental tokens; support abort/cancel.
- Streaming must still surface typed errors and terminal `done` state.

## Structured AI Responses
- Prefer vendor structured output when available (Gemini `responseSchema`/JSON mode; OpenAI `json_schema`; etc.).
- Validate with **zod** on the server; on validation failure, retry once, then surface a clear error.
- Fallback: prompt-guided JSON + zod parse. Never trust unvalidated model output; never send raw schema details to the user.

## Image / Multimodal Input
- Content model uses parts: text + image (`data` base64/data URL + `mimeType`).
- **Client never holds an API key** — the client uploads the image to OUR server route; the server passes it to the adapter.
- Validate image type/size on the server and enforce limits before forwarding to the provider.

## Error Handling & Retries
- Wrap provider failures in `AIError { provider, code, status, retryable, message }` (`src/lib/ai/errors/`).
- Retry transient failures (HTTP 429, 5xx, network) with **exponential backoff + jitter**; honor `Retry-After` when present. `AI_MAX_RETRIES` (default 2).
- Never retry 4xx auth/validation errors.
- Timeouts via `AbortController` (`AI_TIMEOUT_MS`, default 60_000).

## Rate Limits & Error States (UX)
- Map AI errors to user-facing states: `idle → loading → streaming → success | error(rate-limited / quota / offline / unknown)`.
- Provide a retry affordance and clear, non-technical messaging (e.g., "The AI is busy — try again in a moment").
- Log provider + status server-side; never log API keys or full prompts unless strictly necessary.

## Environment Variables (Server-Only)

```
AI_PROVIDER=gemini
GEMINI_API_KEY=              # implemented
DEEPSEEK_API_KEY=            # implemented
OPENROUTER_API_KEY=          # implemented
OPENAI_API_KEY=              # future
ANTHROPIC_API_KEY=           # future
OLLAMA_BASE_URL=             # future (local models)
AI_DEFAULT_MODEL=
AI_MAX_RETRIES=2
AI_TIMEOUT_MS=60000
AI_TEMPERATURE=
AI_MAX_OUTPUT_TOKENS=
```

- Keys are read **only** in server code (route handlers, Server Actions, server utilities). Never `NEXT_PUBLIC_` for secrets.
- Real keys go in `.env.local` (git-ignored). Provide a `.env.example` with placeholders only.
- Before any commit, verify with `git status` that no `.env*` or key material is staged.

## Reusable AI Services
- One service per feature in `src/lib/ai/services/` exposing **typed functions with domain DTOs** (e.g., `generateQuiz(subject, chapter): Promise<Quiz>`).
- Services compose the client; features never import provider SDKs or adapters directly.
- Keep services thin and testable (inject the client/adapter for unit tests).

## Adding a New Provider (Checklist)
1. Implement `AIProviderAdapter` in `providers/<name>/` (reuse `providers/http/openai-compatible.ts` for OpenAI-compatible APIs).
2. Register the factory in `registry.ts` (lazy dynamic import).
3. Add env vars + model defaults in `config.ts`.
4. Verify with the existing verification flow (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`).

No application feature code changes are required when adding a provider.

## Verification
After implementing AI code: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, and exercise the feature in the browser (happy path + error/rate-limit/streaming states). Never claim AI behavior works without verifying it.
