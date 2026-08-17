import { z } from "zod";
import { AIClient } from "@/lib/ai/client";

/**
 * AI Study Buddy Quiz Generator — the second feature-level AI service.
 *
 * Domain logic lives HERE (prompt, strict response schema, DTOs) and nowhere
 * else. The service depends ONLY on the provider-agnostic `AIClient` and uses
 * its existing structured-output path (`generateStructured`) — it never
 * touches provider SDKs, adapters, or configuration directly.
 *
 *   Feature → QuizService → AIClient.generateStructured → ProviderAdapter → Provider
 */

/** Supported quiz difficulty levels. */
export const QUIZ_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type QuizDifficulty = (typeof QUIZ_DIFFICULTIES)[number];

/** Request to generate a quiz. */
export interface QuizRequest {
  topic: string;
  difficulty?: QuizDifficulty;
  questionCount?: number;
  model?: string;
  temperature?: number;
}

/**
 * Strict quiz response schema. The model's output is validated against this
 * before it can reach the UI:
 * - exactly 4 options per question
 * - no duplicate options within a question
 * - `correctIndex` within the valid option range
 * - non-empty prompt and explanation
 * Malformed output is never silently repaired — `generateStructured` retries,
 * then surfaces a structured `validation_error`.
 */
export const quizQuestionSchema = z
  .object({
    prompt: z.string().min(1).max(2000),
    options: z
      .array(z.string().min(1).max(500))
      .length(4)
      .refine((options) => new Set(options).size === options.length, {
        message: "Options must be unique within a question.",
      }),
    correctIndex: z.number().int().min(0),
    explanation: z.string().min(1).max(2000),
  })
  .refine((question) => question.correctIndex < question.options.length, {
    message: "correctIndex must be within the options range.",
    path: ["correctIndex"],
  });

export const quizSchema = z.object({
  topic: z.string().min(1).max(200),
  difficulty: z.enum(QUIZ_DIFFICULTIES),
  questions: z.array(quizQuestionSchema).min(1).max(10),
});

/** A single generated quiz question. */
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/** A generated quiz, strictly validated before reaching the UI. */
export type Quiz = z.infer<typeof quizSchema>;

/** Default number of questions when the request omits `questionCount`. */
export const QUIZ_DEFAULT_QUESTION_COUNT = 5;

const QUIZ_SYSTEM_PROMPT = `You are the AI Study Buddy quiz generator. You create clear, fair multiple-choice questions that help students practice and understand a topic.

Rules:
- Each question must have exactly 4 distinct options (no duplicates).
- correctIndex is the 0-based index of the correct option within the options array.
- Every prompt and explanation must be non-empty.
- Explanations should teach why the answer is correct, not just state it.
- Questions must be answerable from the topic alone and appropriate for the requested difficulty.
- Return ONLY valid JSON matching the requested structure — no text outside the JSON object.`;

export class QuizService {
  private readonly client: AIClient;

  constructor(client: AIClient) {
    this.client = client;
  }

  /** Generates a strictly validated quiz for the given topic. */
  async generateQuiz(request: QuizRequest): Promise<Quiz> {
    return this.client.generateStructured(
      {
        systemPrompt: QUIZ_SYSTEM_PROMPT,
        messages: [{ role: "user", content: this.buildPrompt(request) }],
        model: request.model,
        temperature: request.temperature,
      },
      quizSchema,
    );
  }

  private buildPrompt(request: QuizRequest): string {
    const difficulty = request.difficulty ?? "medium";
    const count = request.questionCount ?? QUIZ_DEFAULT_QUESTION_COUNT;
    return `Create a multiple-choice quiz about: "${request.topic}".
Difficulty: ${difficulty}.
Number of questions: ${count}.

Return ONLY valid JSON matching this exact structure:
{
  "topic": string,
  "difficulty": "easy" | "medium" | "hard",
  "questions": [
    {
      "prompt": string,
      "options": [string, string, string, string],
      "correctIndex": number,
      "explanation": string
    }
  ]
}`;
  }
}

/** Factory — the route wires the active adapter into the client, then the service. */
export function createQuizService(client: AIClient): QuizService {
  return new QuizService(client);
}