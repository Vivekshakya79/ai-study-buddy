import { describe, expect, it } from "vitest";
import type { AIProviderAdapter, AIRequest } from "@/lib/ai/types";
import { AIClient } from "@/lib/ai/client";
import {
  createQuizService,
  quizQuestionSchema,
  quizSchema,
} from "@/lib/ai/services/quiz";

/** Adapter that returns a fixed text reply and records the last request. */
class JsonAdapter implements AIProviderAdapter {
  readonly id = "mock" as const;
  lastRequest: AIRequest | null = null;

  constructor(private readonly reply: string) {}

  async generate(request: AIRequest) {
    this.lastRequest = request;
    return { text: this.reply, model: request.model ?? "mock-model" };
  }

  async *stream() {
    yield { delta: "" };
    yield { delta: "", done: true };
  }
}

function validQuizJson(): string {
  return JSON.stringify({
    topic: "Photosynthesis",
    difficulty: "medium",
    questions: [
      {
        prompt: "Where does photosynthesis occur?",
        options: ["Chloroplast", "Nucleus", "Ribosome", "Mitochondria"],
        correctIndex: 0,
        explanation: "Photosynthesis occurs in the chloroplast.",
      },
      {
        prompt: "Which gas is released by photosynthesis?",
        options: ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"],
        correctIndex: 1,
        explanation: "Plants release oxygen during photosynthesis.",
      },
    ],
  });
}

function makeService(reply: string) {
  const adapter = new JsonAdapter(reply);
  const service = createQuizService(new AIClient(adapter, { maxRetries: 0, timeoutMs: 5000 }));
  return { service, adapter };
}

describe("QuizService", () => {
  it("generates a valid structured quiz", async () => {
    const { service } = makeService(validQuizJson());
    const quiz = await service.generateQuiz({ topic: "Photosynthesis" });
    expect(quiz.topic).toBe("Photosynthesis");
    expect(quiz.difficulty).toBe("medium");
    expect(quiz.questions).toHaveLength(2);
    expect(quiz.questions[0].options).toHaveLength(4);
    expect(quiz.questions[0].correctIndex).toBe(0);
    expect(quiz.questions[0].explanation.length).toBeGreaterThan(0);
  });

  it("constructs the prompt with topic, difficulty, and question count", async () => {
    const { service, adapter } = makeService(validQuizJson());
    await service.generateQuiz({
      topic: "Quadratic equations",
      difficulty: "hard",
      questionCount: 8,
    });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("Quadratic equations");
    expect(prompt).toContain("hard");
    expect(prompt).toContain("8");
  });

  it("passes through model and temperature", async () => {
    const { service, adapter } = makeService(validQuizJson());
    await service.generateQuiz({
      topic: "Photosynthesis",
      model: "custom-model",
      temperature: 0.3,
    });
    expect(adapter.lastRequest?.model).toBe("custom-model");
    expect(adapter.lastRequest?.temperature).toBe(0.3);
  });

  it("always sends the quiz system prompt", async () => {
    const { service, adapter } = makeService(validQuizJson());
    await service.generateQuiz({ topic: "Photosynthesis" });
    expect(adapter.lastRequest?.systemPrompt).toContain("AI Study Buddy quiz generator");
  });

  it("throws validation_error on malformed structured output", async () => {
    const { service } = makeService("this is not json");
    await expect(service.generateQuiz({ topic: "Photosynthesis" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when the quiz has no questions", async () => {
    const { service } = makeService(
      JSON.stringify({ topic: "X", difficulty: "easy", questions: [] }),
    );
    await expect(service.generateQuiz({ topic: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });
});

describe("quizQuestionSchema", () => {
  it("rejects duplicate options within a question", () => {
    const result = quizQuestionSchema.safeParse({
      prompt: "Question?",
      options: ["A", "A", "B", "C"],
      correctIndex: 0,
      explanation: "Explanation.",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a correctIndex outside the options range", () => {
    const result = quizQuestionSchema.safeParse({
      prompt: "Question?",
      options: ["A", "B", "C", "D"],
      correctIndex: 4,
      explanation: "Explanation.",
    });
    expect(result.success).toBe(false);
  });

  it("rejects fewer than four options", () => {
    const result = quizQuestionSchema.safeParse({
      prompt: "Question?",
      options: ["A", "B", "C"],
      correctIndex: 0,
      explanation: "Explanation.",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty explanation", () => {
    const result = quizQuestionSchema.safeParse({
      prompt: "Question?",
      options: ["A", "B", "C", "D"],
      correctIndex: 0,
      explanation: "",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a valid question", () => {
    const result = quizQuestionSchema.safeParse({
      prompt: "Question?",
      options: ["A", "B", "C", "D"],
      correctIndex: 2,
      explanation: "Explanation.",
    });
    expect(result.success).toBe(true);
  });
});

describe("quizSchema", () => {
  it("rejects an invalid difficulty", () => {
    const result = quizSchema.safeParse({
      topic: "X",
      difficulty: "expert",
      questions: [
        {
          prompt: "Q?",
          options: ["A", "B", "C", "D"],
          correctIndex: 0,
          explanation: "E.",
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});