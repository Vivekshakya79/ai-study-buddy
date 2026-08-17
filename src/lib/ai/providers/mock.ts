import type {
  AIProviderAdapter,
  AIRequest,
  AIResponse,
  AIStreamChunk,
} from "@/lib/ai/types";

/**
 * Deterministic test double.
 *
 * NEVER registered in the production path — used only by unit tests to
 * exercise the AI client without any network calls.
 */
export class MockProviderAdapter implements AIProviderAdapter {
  readonly id = "mock" as const;

  private readonly reply: string;

  constructor(reply = "Mock response") {
    this.reply = reply;
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    return { text: this.reply, model: request.model ?? "mock-model" };
  }

  async *stream(): AsyncIterable<AIStreamChunk> {
    yield { delta: this.reply };
    yield { delta: "", done: true };
  }
}

export function createMockAdapter(): AIProviderAdapter {
  return new MockProviderAdapter();
}