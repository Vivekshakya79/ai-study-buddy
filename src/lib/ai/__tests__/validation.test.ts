import { describe, expect, it } from "vitest";
import { chatRequestSchema } from "@/lib/ai/validation";

describe("chatRequestSchema", () => {
  it("accepts a valid text request", () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: "user", content: "Hello" }],
      stream: true,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid multimodal request", () => {
    const result = chatRequestSchema.safeParse({
      messages: [
        [
          { type: "text", text: "What is this?" },
          { type: "image", data: "aGVsbG8=", mimeType: "image/png" },
        ],
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty messages", () => {
    const result = chatRequestSchema.safeParse({ messages: [] });
    expect(result.success).toBe(false);
  });

  it("rejects invalid roles", () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: "admin", content: "x" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty content", () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: "user", content: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects out-of-range temperature", () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: "user", content: "x" }],
      temperature: 3,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid image mime type", () => {
    const result = chatRequestSchema.safeParse({
      messages: [[{ type: "image", data: "x", mimeType: "image/bmp" }]],
    });
    expect(result.success).toBe(false);
  });

  it("accepts optional model and maxOutputTokens", () => {
    const result = chatRequestSchema.safeParse({
      messages: [{ role: "user", content: "x" }],
      model: "gemini-2.5-flash",
      maxOutputTokens: 1024,
    });
    expect(result.success).toBe(true);
  });
});