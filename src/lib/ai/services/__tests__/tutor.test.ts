import { describe, expect, it } from "vitest";
import type { AIMessage, AIProviderAdapter, AIRequest } from "@/lib/ai/types";
import { AIClient } from "@/lib/ai/client";
import { MockProviderAdapter } from "@/lib/ai/providers/mock";
import { createTutorService, TUTOR_MAX_HISTORY_MESSAGES } from "@/lib/ai/services/tutor";

/** Adapter that records the last request it received. */
class RecordingAdapter implements AIProviderAdapter {
  readonly id = "mock" as const;
  lastRequest: AIRequest | null = null;

  async generate(request: AIRequest) {
    this.lastRequest = request;
    return { text: "ok", model: request.model ?? "mock-model" };
  }

  async *stream() {
    yield { delta: "ok" };
    yield { delta: "", done: true };
  }
}

function makeService(reply = "hello") {
  return createTutorService(new AIClient(new MockProviderAdapter(reply)));
}

describe("TutorService", () => {
  it("returns a non-streaming reply", async () => {
    const service = makeService("Let's solve it step by step.");
    const response = await service.chat({
      messages: [{ role: "user", content: "Explain photosynthesis." }],
    });
    expect(response.text).toBe("Let's solve it step by step.");
    expect(response.model).toBe("mock-model");
  });

  it("streams the reply in chunks", async () => {
    const service = makeService("hello");
    const chunks: string[] = [];
    for await (const chunk of service.chatStream({
      messages: [{ role: "user", content: "hi" }],
    })) {
      chunks.push(chunk.delta);
    }
    expect(chunks.join("")).toBe("hello");
  });

  it("caps the history sent to the model", async () => {
    const adapter = new RecordingAdapter();
    const service = createTutorService(new AIClient(adapter));
    const messages = Array.from({ length: TUTOR_MAX_HISTORY_MESSAGES + 5 }, (_, index) => ({
      role: "user" as const,
      content: `message ${index}`,
    }));
    await service.chat({ messages });
    const sent = adapter.lastRequest?.messages;
    expect(Array.isArray(sent)).toBe(true);
    const chatMessages = sent as AIMessage[];
    expect(chatMessages).toHaveLength(TUTOR_MAX_HISTORY_MESSAGES);
    // The oldest messages are dropped; the most recent are kept.
    expect(chatMessages[0]?.content).toBe("message 5");
    expect(chatMessages[chatMessages.length - 1]?.content).toBe(
      `message ${TUTOR_MAX_HISTORY_MESSAGES + 4}`,
    );
  });

  it("passes through model and generation options", async () => {
    const adapter = new RecordingAdapter();
    const service = createTutorService(new AIClient(adapter));
    await service.chat({
      messages: [{ role: "user", content: "hi" }],
      model: "custom-model",
      temperature: 0.2,
      maxOutputTokens: 512,
    });
    expect(adapter.lastRequest?.model).toBe("custom-model");
    expect(adapter.lastRequest?.temperature).toBe(0.2);
    expect(adapter.lastRequest?.maxOutputTokens).toBe(512);
  });

  it("always sends the tutor system prompt", async () => {
    const adapter = new RecordingAdapter();
    const service = createTutorService(new AIClient(adapter));
    await service.chat({ messages: [{ role: "user", content: "hi" }] });
    expect(adapter.lastRequest?.systemPrompt).toContain("AI Study Buddy tutor");
  });
});