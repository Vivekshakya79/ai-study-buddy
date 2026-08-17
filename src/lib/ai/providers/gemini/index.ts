import { GoogleGenAI } from "@google/genai";
import type {
  ContentListUnion,
  GenerateContentConfig,
  GenerateContentResponse,
} from "@google/genai";
import type {
  AIAdapterOptions,
  AIContentPart,
  AIMessage,
  AIProviderAdapter,
  AIRequest,
  AIResponse,
  AIStreamChunk,
} from "@/lib/ai/types";
import { AIError, codeFromHttpStatus } from "@/lib/ai/errors";
import { env } from "@/lib/env";

/**
 * Gemini provider adapter.
 *
 * This is the ONLY module in the codebase that imports `@google/genai`.
 * Everything else talks to the provider-agnostic `AIProviderAdapter` contract.
 */

const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";

export class GeminiProviderAdapter implements AIProviderAdapter {
  readonly id = "gemini" as const;

  private readonly client: GoogleGenAI;
  private readonly defaultModel: string;

  constructor() {
    if (!env.GEMINI_API_KEY) {
      throw new AIError({
        provider: "gemini",
        code: "not_configured",
        message: "Gemini is not configured. Set GEMINI_API_KEY in your environment.",
      });
    }
    this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    this.defaultModel = env.AI_DEFAULT_MODEL ?? GEMINI_DEFAULT_MODEL;
  }

  async generate(request: AIRequest, options?: AIAdapterOptions): Promise<AIResponse> {
    const model = request.model ?? this.defaultModel;
    try {
      const response = await this.client.models.generateContent({
        model,
        contents: toGeminiContents(request),
        config: toGeminiConfig(request, options?.signal),
      });
      return {
        text: response.text ?? "",
        model,
        usage: usageFromResponse(response),
      };
    } catch (error) {
      throw mapGeminiError(error);
    }
  }

  async *stream(request: AIRequest, options?: AIAdapterOptions): AsyncIterable<AIStreamChunk> {
    const model = request.model ?? this.defaultModel;
    try {
      const stream = await this.client.models.generateContentStream({
        model,
        contents: toGeminiContents(request),
        config: toGeminiConfig(request, options?.signal),
      });
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) yield { delta: text };
      }
      yield { delta: "", done: true };
    } catch (error) {
      throw mapGeminiError(error);
    }
  }
}

export function createGeminiAdapter(): AIProviderAdapter {
  return new GeminiProviderAdapter();
}

/** Maps AI messages / multimodal part groups to Gemini `Content[]`. */
function toGeminiContents(request: AIRequest): ContentListUnion {
  const first = request.messages[0];
  if (first && Array.isArray(first)) {
    return (request.messages as AIContentPart[][]).map((parts) => ({
      role: "user",
      parts: parts.map((part) =>
        part.type === "text"
          ? { text: part.text }
          : { inlineData: { mimeType: part.mimeType, data: part.data } },
      ),
    }));
  }
  return (request.messages as AIMessage[]).map((message) => ({
    role: message.role === "assistant" ? "model" : message.role,
    parts: [{ text: message.content }],
  }));
}

/** Maps AI request options to Gemini `GenerateContentConfig`. */
function toGeminiConfig(request: AIRequest, signal?: AbortSignal): GenerateContentConfig {
  const config: GenerateContentConfig = {};
  if (request.systemPrompt) config.systemInstruction = request.systemPrompt;
  if (request.temperature !== undefined) config.temperature = request.temperature;
  if (request.maxOutputTokens !== undefined) config.maxOutputTokens = request.maxOutputTokens;
  if (request.responseSchema !== undefined) {
    config.responseMimeType = "application/json";
    config.responseSchema = request.responseSchema as GenerateContentConfig["responseSchema"];
  }
  if (signal) config.abortSignal = signal;
  return config;
}

function usageFromResponse(response: GenerateContentResponse) {
  const metadata = response.usageMetadata;
  return {
    inputTokens: metadata?.promptTokenCount,
    outputTokens: metadata?.candidatesTokenCount,
  };
}

/**
 * Normalizes any Gemini SDK error into a structured AIError.
 *
 * `GoogleGenAiError` is not exported in the SDK's type declarations, so we
 * detect it structurally (`statusCode`) plus known error names.
 */
function mapGeminiError(error: unknown): AIError {
  if (error instanceof AIError) return error;

  const name = error instanceof Error ? error.name : "";
  if (
    name === "AbortError" ||
    name === "RequestAbortedError" ||
    name === "RequestTimeoutError"
  ) {
    return new AIError({
      provider: "gemini",
      code: "timeout",
      retryable: true,
      message: "Gemini request was aborted or timed out.",
      cause: error,
    });
  }
  if (name === "ConnectionError") {
    return new AIError({
      provider: "gemini",
      code: "network",
      retryable: true,
      message: "Could not reach the Gemini API.",
      cause: error,
    });
  }

  const status = (error as { statusCode?: number }).statusCode;
  if (typeof status === "number") {
    const code = codeFromHttpStatus(status);
    return new AIError({
      provider: "gemini",
      code,
      status,
      retryable: code === "rate_limited" || code === "provider_error" || code === "network",
      message: `Gemini API error (HTTP ${status}): ${
        error instanceof Error ? error.message : "unknown error"
      }`,
      cause: error,
    });
  }

  return new AIError({
    provider: "gemini",
    code: "unknown",
    message: error instanceof Error ? error.message : "Unknown Gemini error",
    cause: error,
  });
}