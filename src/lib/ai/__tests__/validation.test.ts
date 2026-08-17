import { describe, expect, it } from "vitest";
import { chatRequestSchema, quizRequestSchema } from "@/lib/ai/validation";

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

describe("quizRequestSchema", () => {
  it("accepts a valid quiz request", () => {
    const result = quizRequestSchema.safeParse({
      topic: "Photosynthesis",
      difficulty: "medium",
      questionCount: 5,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a minimal request with defaults", () => {
    const result = quizRequestSchema.safeParse({ topic: "Algebra" });
    expect(result.success).toBe(true);
  });

  it("rejects an empty topic", () => {
    const result = quizRequestSchema.safeParse({ topic: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a whitespace-only topic", () => {
    const result = quizRequestSchema.safeParse({ topic: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid difficulty", () => {
    const result = quizRequestSchema.safeParse({ topic: "X", difficulty: "expert" });
    expect(result.success).toBe(false);
  });

  it("rejects a question count of zero", () => {
    const result = quizRequestSchema.safeParse({ topic: "X", questionCount: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects a question count above ten", () => {
    const result = quizRequestSchema.safeParse({ topic: "X", questionCount: 11 });
    expect(result.success).toBe(false);
  });

  it("rejects a non-integer question count", () => {
    const result = quizRequestSchema.safeParse({ topic: "X", questionCount: 2.5 });
    expect(result.success).toBe(false);
  });

  it("accepts optional model and temperature", () => {
    const result = quizRequestSchema.safeParse({
      topic: "X",
      model: "gemini-2.5-flash",
      temperature: 0.4,
    });
    expect(result.success).toBe(true);
  });
});