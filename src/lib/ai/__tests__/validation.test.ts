import { describe, expect, it } from "vitest";
import {
  chatRequestSchema,
  explainRequestSchema,
  flashcardsRequestSchema,
  notesRequestSchema,
  quizRequestSchema,
  tutorRequestSchema,
} from "@/lib/ai/validation";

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

describe("notesRequestSchema", () => {
  it("accepts a valid notes request", () => {
    const result = notesRequestSchema.safeParse({
      material: "Photosynthesis happens in the chloroplast.",
      topic: "Biology",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty material", () => {
    const result = notesRequestSchema.safeParse({ material: "" });
    expect(result.success).toBe(false);
  });

  it("rejects whitespace-only material", () => {
    const result = notesRequestSchema.safeParse({ material: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects material longer than 8000 characters", () => {
    const result = notesRequestSchema.safeParse({ material: "a".repeat(8001) });
    expect(result.success).toBe(false);
  });

  it("accepts material of exactly 8000 characters", () => {
    const result = notesRequestSchema.safeParse({ material: "a".repeat(8000) });
    expect(result.success).toBe(true);
  });

  it("rejects a topic longer than 200 characters", () => {
    const result = notesRequestSchema.safeParse({
      material: "M",
      topic: "t".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("accepts an optional topic", () => {
    const result = notesRequestSchema.safeParse({ material: "M" });
    expect(result.success).toBe(true);
  });

  it("accepts optional model and temperature", () => {
    const result = notesRequestSchema.safeParse({
      material: "M",
      model: "gemini-2.5-flash",
      temperature: 0.4,
    });
    expect(result.success).toBe(true);
  });
});

describe("flashcardsRequestSchema", () => {
  it("accepts a valid flashcards request", () => {
    const result = flashcardsRequestSchema.safeParse({
      material: "Photosynthesis happens in the chloroplast.",
      count: 10,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty material", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "" });
    expect(result.success).toBe(false);
  });

  it("rejects whitespace-only material", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects material longer than 8000 characters", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "a".repeat(8001) });
    expect(result.success).toBe(false);
  });

  it("rejects a count of zero", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "M", count: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects a count above thirty", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "M", count: 31 });
    expect(result.success).toBe(false);
  });

  it("rejects a non-integer count", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "M", count: 2.5 });
    expect(result.success).toBe(false);
  });

  it("accepts an optional count", () => {
    const result = flashcardsRequestSchema.safeParse({ material: "M" });
    expect(result.success).toBe(true);
  });

  it("accepts optional model and temperature", () => {
    const result = flashcardsRequestSchema.safeParse({
      material: "M",
      model: "gemini-2.5-flash",
      temperature: 0.4,
    });
    expect(result.success).toBe(true);
  });
});

describe("explainRequestSchema", () => {
  it("accepts a valid explain request", () => {
    const result = explainRequestSchema.safeParse({
      concept: "Photosynthesis",
      level: "intermediate",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty concept", () => {
    const result = explainRequestSchema.safeParse({ concept: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a whitespace-only concept", () => {
    const result = explainRequestSchema.safeParse({ concept: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects a concept longer than 200 characters", () => {
    const result = explainRequestSchema.safeParse({ concept: "c".repeat(201) });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid level", () => {
    const result = explainRequestSchema.safeParse({ concept: "X", level: "expert" });
    expect(result.success).toBe(false);
  });

  it("accepts an optional level", () => {
    const result = explainRequestSchema.safeParse({ concept: "X" });
    expect(result.success).toBe(true);
  });

  it("accepts optional model and temperature", () => {
    const result = explainRequestSchema.safeParse({
      concept: "X",
      model: "gemini-2.5-flash",
      temperature: 0.4,
    });
    expect(result.success).toBe(true);
  });
});

describe("tutorRequestSchema context", () => {
  it("accepts a valid context", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
      context: "Photosynthesis happens in the chloroplast.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty context", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
      context: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a whitespace-only context", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
      context: "   ",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a context longer than 8000 characters", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
      context: "a".repeat(8001),
    });
    expect(result.success).toBe(false);
  });

  it("accepts a context of exactly 8000 characters", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
      context: "a".repeat(8000),
    });
    expect(result.success).toBe(true);
  });

  it("accepts a request without context", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [{ role: "user", content: "Explain this." }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts context alongside valid messages and options", () => {
    const result = tutorRequestSchema.safeParse({
      messages: [
        { role: "user", content: "Explain this." },
        { role: "assistant", content: "Sure." },
      ],
      context: "Material",
      model: "gemini-2.5-flash",
      temperature: 0.4,
      stream: true,
    });
    expect(result.success).toBe(true);
  });
});