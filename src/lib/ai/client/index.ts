import { z, toJSONSchema } from "zod";
import type {
  AIProviderAdapter,
  AIProviderId,
  AIRequest,
  AIResponse,
  AIStreamChunk,
} from "@/lib/ai/types";
import { AIError, isAIError, isRetryableError } from "@/lib/ai/errors";
import { aiConfig } from "@/lib/ai/config";
import { logAIEvent } from "@/lib/ai/logger";

/**
 * Provider-agnostic AI client.
 *
 * Wraps any `AIProviderAdapter` with retries, timeouts, structured-output
 * validation, and privacy-safe logging. Feature code uses this client and
 * never touches provider SDKs directly.
 */

export interface AIClientOptions {
  maxRetries?: number;
  timeoutMs?: number;
}

const BASE_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 10_000;
const STRUCTURED_RETRIES = 2;

export class AIClient {
  private readonly adapter: AIProviderAdapter;
  private readonly options: AIClientOptions;

  constructor(adapter: AIProviderAdapter, options: AIClientOptions = {}) {
    this.adapter = adapter;
    this.options = options;
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    const maxRetries = this.options.maxRetries ?? aiConfig.maxRetries;
    const timeoutMs = this.options.timeoutMs ?? aiConfig.timeoutMs;
    const startedAt = Date.now();
    const normalized = this.normalize(request);

    return this.withRetry(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await Promise.race([
          this.adapter.generate(normalized, { signal: controller.signal }),
          abortPromise(controller.signal, this.adapter.id, timeoutMs),
        ]);
        logAIEvent({
          provider: this.adapter.id,
          model: response.model,
          status: "success",
          durationMs: Date.now() - startedAt,
          usage: response.usage,
        });
        return response;
      } catch (error) {
        if (controller.signal.aborted && !isAIError(error)) {
          throw new AIError({
            provider: this.adapter.id,
            code: "timeout",
            retryable: true,
            message: `AI request timed out after ${timeoutMs}ms.`,
            cause: error,
          });
        }
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }, maxRetries);
  }

  async *stream(request: AIRequest): AsyncIterable<AIStreamChunk> {
    const maxRetries = this.options.maxRetries ?? aiConfig.maxRetries;
    const timeoutMs = this.options.timeoutMs ?? aiConfig.timeoutMs;
    const startedAt = Date.now();
    const normalized = this.normalize(request);

    // Setup phase (creating the stream + first chunk) is retried; once the
    // stream is flowing we never retry mid-stream.
    const { iterator, timer, first } = await this.withRetry(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const iterator = this.adapter.stream(normalized, {
        signal: controller.signal,
      })[Symbol.asyncIterator]();
      const first = await Promise.race([
        iterator.next(),
        abortPromise(controller.signal, this.adapter.id, timeoutMs),
      ]);
      return { iterator, timer, first };
    }, maxRetries);

    try {
      clearTimeout(timer);
      if (first && !first.done) yield first.value;
      while (true) {
        const { done, value } = await iterator.next();
        if (done) break;
        yield value;
      }
    } finally {
      logAIEvent({
        provider: this.adapter.id,
        model: normalized.model ?? "default",
        status: "success",
        durationMs: Date.now() - startedAt,
      });
    }
  }

  /**
   * Structured output: asks the provider for JSON (via `responseSchema`),
   * parses it, and validates it against the zod schema. Retries once when the
   * model returns something that does not match.
   */
  async generateStructured<T>(request: AIRequest, schema: z.ZodType<T>): Promise<T> {
    const jsonSchema = toJSONSchema(schema);
    let lastError: unknown;

    for (let attempt = 0; attempt < STRUCTURED_RETRIES; attempt += 1) {
      const response = await this.generate({ ...request, responseSchema: jsonSchema });
      const parsed = parseJson(response.text);
      const result = schema.safeParse(parsed);
      if (result.success) return result.data;
      lastError = result.error;
    }

    throw new AIError({
      provider: this.adapter.id,
      code: "validation_error",
      message: "The AI returned output that did not match the expected schema.",
      cause: lastError,
    });
  }

  private normalize(request: AIRequest): AIRequest {
    return {
      ...request,
      temperature: request.temperature ?? aiConfig.temperature,
      maxOutputTokens: request.maxOutputTokens ?? aiConfig.maxOutputTokens,
    };
  }

  private async withRetry<T>(fn: () => Promise<T>, maxRetries: number): Promise<T> {
    let attempt = 0;
    for (;;) {
      try {
        return await fn();
      } catch (error) {
        if (!isRetryableError(error) || attempt >= maxRetries) throw error;
        await sleep(backoffDelay(attempt, error));
        attempt += 1;
      }
    }
  }
}

function abortPromise(
  signal: AbortSignal,
  provider: AIProviderId,
  timeoutMs: number,
): Promise<never> {
  return new Promise((_, reject) => {
    signal.addEventListener(
      "abort",
      () => {
        reject(
          new AIError({
            provider,
            code: "timeout",
            retryable: true,
            message: `AI request timed out after ${timeoutMs}ms.`,
          }),
        );
      },
      { once: true },
    );
  });
}

function backoffDelay(attempt: number, error: unknown): number {
  if (isAIError(error) && error.retryAfterMs !== undefined) {
    return Math.min(error.retryAfterMs, MAX_BACKOFF_MS);
  }
  const base = BASE_BACKOFF_MS * 2 ** attempt;
  const jitter = Math.random() * 250;
  return Math.min(base + jitter, MAX_BACKOFF_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}