import type {
  AIAdapterOptions,
  AIContentPart,
  AIMessage,
  AIProviderAdapter,
  AIProviderId,
  AIRequest,
  AIResponse,
  AIStreamChunk,
} from "@/lib/ai/types";
import { AIError, codeFromHttpStatus } from "@/lib/ai/errors";

/**
 * Generic OpenAI-compatible chat-completions adapter (plain HTTP, no SDK).
 *
 * Used by DeepSeek and OpenRouter (and any future OpenAI-compatible provider)
 * so they share zero code with Google's SDK. Each provider is still isolated
 * behind its own factory in `providers/<provider>/`.
 */

export interface OpenAICompatibleAdapterConfig {
  id: AIProviderId;
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
}

interface ChatCompletionMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatCompletionRequest {
  model: string;
  messages: ChatCompletionMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  response_format?: { type: "json_object" };
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

const JSON_MODE_SYSTEM_PROMPT =
  "Respond with valid JSON only. Do not include markdown, explanations, or trailing text.";

export class OpenAICompatibleAdapter implements AIProviderAdapter {
  readonly id: AIProviderId;

  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultModel: string;

  constructor(config: OpenAICompatibleAdapterConfig) {
    this.id = config.id;
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.apiKey = config.apiKey;
    this.defaultModel = config.defaultModel;
  }

  async generate(request: AIRequest, options?: AIAdapterOptions): Promise<AIResponse> {
    const model = request.model ?? this.defaultModel;
    const body: ChatCompletionRequest = {
      model,
      messages: toChatMessages(request),
      ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
      ...(request.maxOutputTokens !== undefined ? { max_tokens: request.maxOutputTokens } : {}),
      ...(request.responseSchema !== undefined ? { response_format: { type: "json_object" as const } } : {}),
    };

    const response = await this.fetchJson<ChatCompletionResponse>(body, options?.signal);
    const text = response.choices?.[0]?.message?.content ?? "";
    return {
      text,
      model,
      usage: {
        inputTokens: response.usage?.prompt_tokens,
        outputTokens: response.usage?.completion_tokens,
      },
    };
  }

  async *stream(request: AIRequest, options?: AIAdapterOptions): AsyncIterable<AIStreamChunk> {
    const model = request.model ?? this.defaultModel;
    const body: ChatCompletionRequest = {
      model,
      messages: toChatMessages(request),
      stream: true,
      ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
      ...(request.maxOutputTokens !== undefined ? { max_tokens: request.maxOutputTokens } : {}),
    };

    const response = await this.fetch(body, options?.signal);
    if (!response.body) {
      throw new AIError({
        provider: this.id,
        code: "network",
        retryable: true,
        message: "Provider returned an empty stream.",
      });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (!line.startsWith("data:")) continue;

          const data = line.slice(5).trim();
          if (data === "[DONE]") {
            yield { delta: "", done: true };
            return;
          }

          const chunk = parseSseJson(data);
          const delta = chunk?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            yield { delta };
          }
        }
      }
      yield { delta: "", done: true };
    } finally {
      reader.releaseLock();
    }
  }

  private async fetch(body: ChatCompletionRequest, signal?: AbortSignal): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new AIError({
          provider: this.id,
          code: "timeout",
          retryable: true,
          message: "Request to the AI provider was aborted.",
          cause: error,
        });
      }
      throw new AIError({
        provider: this.id,
        code: "network",
        retryable: true,
        message: "Could not reach the AI provider.",
        cause: error,
      });
    }

    if (!response.ok) {
      throw await this.errorFromResponse(response);
    }
    return response;
  }

  private async fetchJson<T>(body: ChatCompletionRequest, signal?: AbortSignal): Promise<T> {
    const response = await this.fetch(body, signal);
    try {
      return (await response.json()) as T;
    } catch (error) {
      throw new AIError({
        provider: this.id,
        code: "provider_error",
        retryable: true,
        message: "Provider returned an unreadable response.",
        cause: error,
      });
    }
  }

  private async errorFromResponse(response: Response): Promise<AIError> {
    const status = response.status;
    const code = codeFromHttpStatus(status);
    const retryAfter = response.headers.get("retry-after");
    const retryAfterMs = retryAfter ? parseRetryAfter(retryAfter) : undefined;

    let detail = "";
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      detail = body.error?.message ?? "";
    } catch {
      // Non-JSON error body — ignore.
    }

    return new AIError({
      provider: this.id,
      code,
      status,
      retryable: code === "rate_limited" || code === "provider_error" || code === "network",
      retryAfterMs,
      message: detail
        ? `AI provider error (HTTP ${status}): ${detail}`
        : `AI provider error (HTTP ${status}).`,
    });
  }
}

/** Maps AI messages / multimodal part groups to OpenAI chat messages. */
function toChatMessages(request: AIRequest): ChatCompletionMessage[] {
  const messages: ChatCompletionMessage[] = [];

  if (request.systemPrompt) {
    messages.push({ role: "system", content: request.systemPrompt });
  }
  if (request.responseSchema !== undefined) {
    messages.push({ role: "system", content: JSON_MODE_SYSTEM_PROMPT });
  }

  const first = request.messages[0];
  if (first && Array.isArray(first)) {
    // Multimodal groups: the OpenAI-compatible path only supports text parts.
    for (const group of request.messages as AIContentPart[][]) {
      const text = group
        .filter((part): part is Extract<AIContentPart, { type: "text" }> => part.type === "text")
        .map((part) => part.text)
        .join("\n");
      if (text) messages.push({ role: "user", content: text });
    }
  } else {
    for (const message of request.messages as AIMessage[]) {
      messages.push({ role: message.role, content: message.content });
    }
  }

  return messages;
}

function parseSseJson(data: string): { choices?: Array<{ delta?: { content?: string } }> } | null {
  try {
    return JSON.parse(data) as { choices?: Array<{ delta?: { content?: string } }> };
  } catch {
    return null;
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}

function parseRetryAfter(value: string): number | undefined {
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  return undefined;
}