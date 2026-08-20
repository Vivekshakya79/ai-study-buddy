import { describe, expect, it } from "vitest";
import type { AIProviderAdapter, AIRequest } from "@/lib/ai/types";
import { AIClient } from "@/lib/ai/client";
import {
  createConceptExplainerService,
  explanationSchema,
} from "@/lib/ai/services/explainer";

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

function validExplanationJson(): string {
  return JSON.stringify({
    concept: "Photosynthesis",
    level: "intermediate",
    summary: "Photosynthesis is how plants make food from sunlight.",
    steps: [
      {
        title: "What plants need",
        content: "Plants need sunlight, water, and carbon dioxide.",
      },
      {
        title: "What plants make",
        content: "They make glucose and release oxygen.",
      },
    ],
    examples: [
      {
        problem: "Where does photosynthesis happen?",
        solution: "In the chloroplast, using chlorophyll.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Thinking plants breathe in oxygen at night.",
        correction: "Plants respire too, but photosynthesis needs light.",
      },
    ],
    keyTakeaways: ["Photosynthesis makes food from light.", "Oxygen is a byproduct."],
    relatedConcepts: ["Chlorophyll", "Respiration"],
  });
}

function makeService(reply: string) {
  const adapter = new JsonAdapter(reply);
  const service = createConceptExplainerService(
    new AIClient(adapter, { maxRetries: 0, timeoutMs: 5000 }),
  );
  return { service, adapter };
}

describe("ConceptExplainerService", () => {
  it("generates a valid structured explanation", async () => {
    const { service } = makeService(validExplanationJson());
    const explanation = await service.explain({ concept: "Photosynthesis" });
    expect(explanation.concept).toBe("Photosynthesis");
    expect(explanation.level).toBe("intermediate");
    expect(explanation.summary.length).toBeGreaterThan(0);
    expect(explanation.steps.length).toBeGreaterThanOrEqual(2);
    expect(explanation.examples.length).toBeGreaterThanOrEqual(1);
    expect(explanation.commonMistakes.length).toBeGreaterThanOrEqual(1);
    expect(explanation.keyTakeaways.length).toBeGreaterThanOrEqual(1);
  });

  it("forwards the concept into the prompt", async () => {
    const { service, adapter } = makeService(validExplanationJson());
    await service.explain({ concept: "Quadratic equations" });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("Quadratic equations");
  });

  it("forwards the level into the prompt", async () => {
    const { service, adapter } = makeService(validExplanationJson());
    await service.explain({ concept: "Photosynthesis", level: "advanced" });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("advanced");
  });

  it("applies the default level when omitted", async () => {
    const { service, adapter } = makeService(validExplanationJson());
    await service.explain({ concept: "Photosynthesis" });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("intermediate");
  });

  it("passes through model and temperature", async () => {
    const { service, adapter } = makeService(validExplanationJson());
    await service.explain({
      concept: "Photosynthesis",
      model: "custom-model",
      temperature: 0.3,
    });
    expect(adapter.lastRequest?.model).toBe("custom-model");
    expect(adapter.lastRequest?.temperature).toBe(0.3);
  });

  it("always sends the explainer system prompt", async () => {
    const { service, adapter } = makeService(validExplanationJson());
    await service.explain({ concept: "Photosynthesis" });
    expect(adapter.lastRequest?.systemPrompt).toContain("AI Study Buddy concept explainer");
  });

  it("throws validation_error on malformed structured output", async () => {
    const { service } = makeService("this is not json");
    await expect(service.explain({ concept: "Photosynthesis" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when the summary is empty", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "",
        steps: [{ title: "S", content: "C" }],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when there are fewer than two steps", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [{ title: "S", content: "C" }],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a step has an empty title", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "", content: "C" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a step has empty content", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "S", content: "" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when an example has an empty problem", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "S", content: "C" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when an example has an empty solution", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "S", content: "C" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "P", solution: "" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a mistake has an empty correction", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "S", content: "C" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "" }],
        keyTakeaways: ["T"],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when key takeaways are empty", async () => {
    const { service } = makeService(
      JSON.stringify({
        concept: "X",
        level: "beginner",
        summary: "S",
        steps: [
          { title: "S", content: "C" },
          { title: "S2", content: "C2" },
        ],
        examples: [{ problem: "P", solution: "S" }],
        commonMistakes: [{ mistake: "M", correction: "C" }],
        keyTakeaways: [],
        relatedConcepts: [],
      }),
    );
    await expect(service.explain({ concept: "X" })).rejects.toMatchObject({
      code: "validation_error",
    });
  });
});

describe("explanationSchema", () => {
  it("rejects an invalid level", () => {
    const result = explanationSchema.safeParse({
      concept: "X",
      level: "expert",
      summary: "S",
      steps: [
        { title: "S", content: "C" },
        { title: "S2", content: "C2" },
      ],
      examples: [{ problem: "P", solution: "S" }],
      commonMistakes: [{ mistake: "M", correction: "C" }],
      keyTakeaways: ["T"],
      relatedConcepts: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty concept", () => {
    const result = explanationSchema.safeParse({
      concept: "",
      level: "beginner",
      summary: "S",
      steps: [
        { title: "S", content: "C" },
        { title: "S2", content: "C2" },
      ],
      examples: [{ problem: "P", solution: "S" }],
      commonMistakes: [{ mistake: "M", correction: "C" }],
      keyTakeaways: ["T"],
      relatedConcepts: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty mistake", () => {
    const result = explanationSchema.safeParse({
      concept: "X",
      level: "beginner",
      summary: "S",
      steps: [
        { title: "S", content: "C" },
        { title: "S2", content: "C2" },
      ],
      examples: [{ problem: "P", solution: "S" }],
      commonMistakes: [{ mistake: "", correction: "C" }],
      keyTakeaways: ["T"],
      relatedConcepts: [],
    });
    expect(result.success).toBe(false);
  });

  it("accepts a valid explanation without related concepts", () => {
    const result = explanationSchema.safeParse({
      concept: "X",
      level: "beginner",
      summary: "S",
      steps: [
        { title: "S", content: "C" },
        { title: "S2", content: "C2" },
      ],
      examples: [{ problem: "P", solution: "S" }],
      commonMistakes: [{ mistake: "M", correction: "C" }],
      keyTakeaways: ["T"],
      relatedConcepts: [],
    });
    expect(result.success).toBe(true);
  });
});