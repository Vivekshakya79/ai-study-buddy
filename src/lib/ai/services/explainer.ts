import { z } from "zod";
import { AIClient } from "@/lib/ai/client";

/**
 * AI Study Buddy Concept Explainer — the fourth feature-level AI service.
 *
 * Domain logic lives HERE (prompts, strict response schema, DTOs) and nowhere
 * else. The service depends ONLY on the provider-agnostic `AIClient` and uses
 * its existing structured-output path (`generateStructured`) — it never
 * touches provider SDKs, adapters, or configuration directly.
 *
 *   Feature → ConceptExplainerService → AIClient.generateStructured → ProviderAdapter → Provider
 */

/** Supported explanation levels (mapped to Class 6–12 bands in the prompt). */
export const EXPLAINER_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type ExplainerLevel = (typeof EXPLAINER_LEVELS)[number];

/** Default level when the request omits `level`. */
export const EXPLAINER_DEFAULT_LEVEL: ExplainerLevel = "intermediate";

/** Bounds for the generated explanation structure (keeps responses focused). */
export const STEPS_MIN = 2;
export const STEPS_MAX = 8;
export const EXAMPLES_MIN = 1;
export const EXAMPLES_MAX = 4;
export const MISTAKES_MIN = 1;
export const MISTAKES_MAX = 6;
export const TAKEAWAYS_MIN = 1;
export const TAKEAWAYS_MAX = 8;
export const RELATED_MAX = 6;

/** Request to explain a concept. */
export interface ExplainRequest {
  concept: string;
  level?: ExplainerLevel;
  model?: string;
  temperature?: number;
}

/**
 * Strict explanation response schema. The model's output is validated against
 * this before it can reach the UI:
 * - non-empty concept, level, and summary
 * - 2–8 learning-progression steps with non-empty title and content
 * - 1–4 worked examples with non-empty problem and solution
 * - 1–6 common mistakes with non-empty mistake and correction
 * - 1–8 non-empty key takeaways
 * - 0–6 related concepts (optional)
 * Malformed output is never silently repaired — `generateStructured` retries,
 * then surfaces a structured `validation_error`.
 */
export const explanationSchema = z.object({
  concept: z.string().min(1).max(200),
  level: z.enum(EXPLAINER_LEVELS),
  summary: z.string().min(1).max(2000),
  steps: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        content: z.string().min(1).max(2000),
      }),
    )
    .min(STEPS_MIN)
    .max(STEPS_MAX),
  examples: z
    .array(
      z.object({
        problem: z.string().min(1).max(500),
        solution: z.string().min(1).max(2000),
      }),
    )
    .min(EXAMPLES_MIN)
    .max(EXAMPLES_MAX),
  commonMistakes: z
    .array(
      z.object({
        mistake: z.string().min(1).max(500),
        correction: z.string().min(1).max(1000),
      }),
    )
    .min(MISTAKES_MIN)
    .max(MISTAKES_MAX),
  keyTakeaways: z.array(z.string().min(1).max(500)).min(TAKEAWAYS_MIN).max(TAKEAWAYS_MAX),
  relatedConcepts: z.array(z.string().min(1).max(200)).min(0).max(RELATED_MAX),
});

/** A single learning-progression step. */
export type ExplanationStep = z.infer<typeof explanationSchema>["steps"][number];

/** A single worked example. */
export type ExplanationExample = z.infer<typeof explanationSchema>["examples"][number];

/** A single common mistake. */
export type ExplanationMistake = z.infer<typeof explanationSchema>["commonMistakes"][number];

/** A generated concept explanation, strictly validated before reaching the UI. */
export type ConceptExplanation = z.infer<typeof explanationSchema>;

const EXPLAINER_SYSTEM_PROMPT = `You are the AI Study Buddy concept explainer. You explain concepts clearly so students from Class 6 to Class 12 can actually understand them.

Rules:
- Explain at the requested level: "beginner" (Class 6–8), "intermediate" (Class 9–10), "advanced" (Class 11–12).
- Prioritize factual accuracy. Never invent facts, formulas, citations, or claims not supported by established knowledge.
- If you are unsure about something, acknowledge the uncertainty honestly instead of fabricating an answer.
- Build understanding from the basics up to deeper understanding, one step at a time.
- Use concrete, age-appropriate examples that a student can relate to.
- Point out common mistakes students make and how to avoid them.
- Keep every field non-empty and within the requested structure.
- Return ONLY valid JSON matching the requested structure — no text outside the JSON object.`;

export class ConceptExplainerService {
  private readonly client: AIClient;

  constructor(client: AIClient) {
    this.client = client;
  }

  /** Generates a strictly validated structured explanation for a concept. */
  async explain(request: ExplainRequest): Promise<ConceptExplanation> {
    const level = request.level ?? EXPLAINER_DEFAULT_LEVEL;
    return this.client.generateStructured(
      {
        systemPrompt: EXPLAINER_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: this.buildExplainPrompt(request.concept, level),
          },
        ],
        model: request.model,
        temperature: request.temperature,
      },
      explanationSchema,
    );
  }

  private buildExplainPrompt(concept: string, level: ExplainerLevel): string {
    return `Explain the concept: "${concept}".
Level: ${level} (${levelLabel(level)}).

Return ONLY valid JSON matching this exact structure:
{
  "concept": string,
  "level": "beginner" | "intermediate" | "advanced",
  "summary": string,
  "steps": [
    {
      "title": string,
      "content": string
    }
  ],
  "examples": [
    {
      "problem": string,
      "solution": string
    }
  ],
  "commonMistakes": [
    {
      "mistake": string,
      "correction": string
    }
  ],
  "keyTakeaways": [string, ...],
  "relatedConcepts": [string, ...]
}`;
  }
}

function levelLabel(level: ExplainerLevel): string {
  switch (level) {
    case "beginner":
      return "Class 6–8";
    case "intermediate":
      return "Class 9–10";
    case "advanced":
      return "Class 11–12";
  }
}

/** Factory — the route wires the active adapter into the client, then the service. */
export function createConceptExplainerService(client: AIClient): ConceptExplainerService {
  return new ConceptExplainerService(client);
}