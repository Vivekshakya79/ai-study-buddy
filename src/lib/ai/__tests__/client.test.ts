import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AIClient } from "@/lib/ai/client";
import { AIError } from "@/lib/ai/errors";
import { MockProviderAdapter } from "@/lib/ai/providers/mock";

describe("AIClient", () => {
  it("returns the provider response", async () => {
    const client = new AIClient(new MockProviderAdapter("hello"));
    const response = await client.generate({ messages: [{ role: "user", content: "hi" }] });
    expect(response.text).toBe("hello");
    expect(response.model).toBe("mock-model");
  });

  it("streams chunks from the provider", async () => {
    const client = new AIClient(new MockProviderAdapter("hello"));
    const chunks: string[] = [];
    for await (const chunk of client.stream({ messages: [{ role: "user", content: "hi" }] })) {
      chunks.push(chunk.delta);
    }
    expect(chunks.join("")).toBe("hello");
  });

  it("retries retryable errors up to maxRetries", async () => {
    let calls = 0;
    const failing = {
      id: "mock" as const,
      async generate() {
        calls += 1;
        if (calls < 3) throw new AIError({ code: "rate_limited", message: "busy" });
        return { text: "ok", model: "mock-model" };
      },
      async *stream() {
        yield { delta: "ok" };
        yield { delta: "", done: true };
      },
    };
    const client = new AIClient(failing, { maxRetries: 2, timeoutMs: 5000 });
    const response = await client.generate({ messages: [{ role: "user", content: "hi" }] });
    expect(response.text).toBe("ok");
    expect(calls).toBe(3);
  });

  it("does not retry non-retryable errors", async () => {
    let calls = 0;
    const failing = {
      id: "mock" as const,
      async generate() {
        calls += 1;
        throw new AIError({ code: "auth_error", message: "bad key" });
      },
      async *stream() {
        yield { delta: "x" };
      },
    };
    const client = new AIClient(failing, { maxRetries: 2, timeoutMs: 5000 });
    await expect(
      client.generate({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ code: "auth_error" });
    expect(calls).toBe(1);
  });

  it("times out when the provider hangs", async () => {
    const hanging = {
      id: "mock" as const,
      async generate(
        _request: unknown,
        options?: { signal?: AbortSignal },
      ): Promise<never> {
        return new Promise((_resolve, reject) => {
          options?.signal?.addEventListener(
            "abort",
            () => reject(new AIError({ code: "timeout", retryable: true, message: "aborted" })),
            { once: true },
          );
        });
      },
      async *stream() {
        yield { delta: "x" };
      },
    };
    const client = new AIClient(hanging, { maxRetries: 0, timeoutMs: 50 });
    await expect(
      client.generate({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("validates structured output and retries once on mismatch", async () => {
    let calls = 0;
    const adapter = {
      id: "mock" as const,
      async generate() {
        calls += 1;
        return {
          text: calls === 1 ? "not json" : JSON.stringify({ answer: 42 }),
          model: "mock-model",
        };
      },
      async *stream() {
        yield { delta: "x" };
      },
    };
    const client = new AIClient(adapter, { maxRetries: 0, timeoutMs: 5000 });
    const schema = z.object({ answer: z.number() });
    const result = await client.generateStructured(
      { messages: [{ role: "user", content: "hi" }] },
      schema,
    );
    expect(result).toEqual({ answer: 42 });
    expect(calls).toBe(2);
  });

  it("throws validation_error when structured output never matches", async () => {
    const adapter = {
      id: "mock" as const,
      async generate() {
        return { text: "still not json", model: "mock-model" };
      },
      async *stream() {
        yield { delta: "x" };
      },
    };
    const client = new AIClient(adapter, { maxRetries: 0, timeoutMs: 5000 });
    const schema = z.object({ answer: z.number() });
    await expect(
      client.generateStructured({ messages: [{ role: "user", content: "hi" }] }, schema),
    ).rejects.toMatchObject({ code: "validation_error" });
  });
});