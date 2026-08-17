/**
 * AI provider abstraction — the single source of truth for the AI layer's
 * public types.
 *
 * Dependency direction (enforced by the architecture):
 *   Feature → AI Service / Domain Logic → AI Client → Provider Adapter
 *           → Provider SDK / HTTP API → Gemini / DeepSeek / OpenRouter / Future
 *
 * These types are intentionally pure (no server-only imports) so they can be
 * shared safely between server and client code.
 */

/** All provider identifiers the system knows about. */
export const AI_PROVIDER_IDS = [
  "gemini",
  "deepseek",
  "openrouter",
  "openai",
  "anthropic",
  "local",
  "mock",
] as const;

export type AIProviderId = (typeof AI_PROVIDER_IDS)[number];

/** A single chat message. */
export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** A multimodal content part (text or inline image). */
export type AIContentPart =
  | { type: "text"; text: string }
  | {
      type: "image";
      data: string;
      mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
    };

/**
 * A request to the AI layer.
 *
 * `messages` is either a flat list of chat messages or a list of multimodal
 * part groups (one group per user turn).
 */
export interface AIRequest {
  model?: string;
  systemPrompt?: string;
  messages: AIMessage[] | AIContentPart[][];
  temperature?: number;
  maxOutputTokens?: number;
  /** JSON Schema (from zod) used for structured output where supported. */
  responseSchema?: unknown;
}

/** A single streamed text delta. */
export interface AIStreamChunk {
  delta: string;
  done?: boolean;
}

/** Token usage reported by a provider (when available). */
export interface AIUsage {
  inputTokens?: number;
  outputTokens?: number;
}

/** A completed (non-streamed) response. */
export interface AIResponse {
  text: string;
  model: string;
  usage?: AIUsage;
}

/** Options passed to an adapter call. */
export interface AIAdapterOptions {
  signal?: AbortSignal;
}

/**
 * The contract every provider adapter must implement.
 *
 * Adapters translate the provider-agnostic `AIRequest` into the provider's
 * native API and map provider errors into `AIError`. They never contain
 * feature/domain logic.
 */
export interface AIProviderAdapter {
  readonly id: AIProviderId;
  generate(request: AIRequest, options?: AIAdapterOptions): Promise<AIResponse>;
  stream(request: AIRequest, options?: AIAdapterOptions): AsyncIterable<AIStreamChunk>;
}

/** Resolved provider + model configuration. */
export interface AIModelConfig {
  provider: AIProviderId;
  model: string;
}

/** A persisted chat session (used by feature services in later milestones). */
export interface ChatSession {
  id: string;
  title: string;
  messages: AIMessage[];
}