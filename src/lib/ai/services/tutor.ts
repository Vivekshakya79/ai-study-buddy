import type { AIMessage, AIStreamChunk } from "@/lib/ai/types";
import { AIClient } from "@/lib/ai/client";

/**
 * AI Study Buddy Tutor — the first feature-level AI service.
 *
 * Domain logic lives HERE (prompts, history handling, DTOs) and nowhere else.
 * The service depends ONLY on the provider-agnostic `AIClient`; it never
 * touches provider SDKs, adapters, or configuration directly.
 *
 *   Feature → TutorService → AIClient → ProviderAdapter → Provider
 */

/** A single message in a tutor conversation. */
export interface TutorMessage {
  role: "user" | "assistant";
  content: string;
}

/** Request to the tutor service (streaming is a method choice, not a field). */
export interface TutorRequest {
  messages: TutorMessage[];
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

/** Non-streaming tutor response. */
export interface TutorResponse {
  text: string;
  model: string;
  usage?: { inputTokens?: number; outputTokens?: number };
}

/** Streaming tutor chunk — same shape as the AI layer's stream chunk. */
export type TutorStreamChunk = AIStreamChunk;

/** Maximum conversation messages sent to the model (bounds token usage). */
export const TUTOR_MAX_HISTORY_MESSAGES = 20;

const TUTOR_SYSTEM_PROMPT = `You are the AI Study Buddy tutor — a patient, encouraging study companion for students of all levels.

Teaching principles:
- Explain concepts step by step, building from what the student already knows.
- Use the Socratic method: ask guiding questions to help the student reason, but always give a clear answer when asked directly.
- Adapt to the student's level; define jargon before using it.
- Use concrete examples and simple analogies.
- When the student is confused, rephrase and break the problem into smaller parts.
- Encourage the student to attempt problems before revealing the full solution.
- Keep responses focused and readable: short paragraphs, lists, and clear headings where helpful.
- Never invent facts, formulas, or citations; if you are unsure, say so honestly.
- Be encouraging and never condescending.`;

export class TutorService {
  private readonly client: AIClient;

  constructor(client: AIClient) {
    this.client = client;
  }

  /** Non-streaming tutor reply. */
  async chat(request: TutorRequest): Promise<TutorResponse> {
    const response = await this.client.generate(this.toAIRequest(request));
    return { text: response.text, model: response.model, usage: response.usage };
  }

  /** Streaming tutor reply (incremental deltas). */
  async *chatStream(request: TutorRequest): AsyncIterable<TutorStreamChunk> {
    for await (const chunk of this.client.stream(this.toAIRequest(request))) {
      yield chunk;
    }
  }

  private toAIRequest(request: TutorRequest) {
    return {
      systemPrompt: TUTOR_SYSTEM_PROMPT,
      messages: this.toAIMessages(request.messages),
      model: request.model,
      temperature: request.temperature,
      maxOutputTokens: request.maxOutputTokens,
    };
  }

  private toAIMessages(messages: TutorMessage[]): AIMessage[] {
    return messages.slice(-TUTOR_MAX_HISTORY_MESSAGES).map((message) => ({
      role: message.role,
      content: message.content,
    }));
  }
}

/** Factory — the route wires the active adapter into the client, then the service. */
export function createTutorService(client: AIClient): TutorService {
  return new TutorService(client);
}