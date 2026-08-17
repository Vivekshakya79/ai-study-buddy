import { describe, expect, it } from "vitest";
import type { AIProviderAdapter, AIRequest } from "@/lib/ai/types";
import { AIClient } from "@/lib/ai/client";
import {
  createStudyNotesService,
  flashcardsSchema,
  notesSchema,
} from "@/lib/ai/services/study-notes";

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

function validNotesJson(): string {
  return JSON.stringify({
    title: "Photosynthesis",
    summary: "Photosynthesis is how plants make food from sunlight.",
    sections: [
      {
        heading: "Where it happens",
        points: ["It occurs in the chloroplast.", "Chlorophyll absorbs light."],
      },
      {
        heading: "What it produces",
        points: ["Glucose is produced.", "Oxygen is released."],
      },
    ],
    keyTerms: [
      { term: "Chloroplast", definition: "The organelle where photosynthesis occurs." },
      { term: "Chlorophyll", definition: "The green pigment that absorbs light." },
    ],
  });
}

function validFlashcardsJson(): string {
  return JSON.stringify({
    title: "Photosynthesis",
    cards: [
      { front: "Where does photosynthesis occur?", back: "In the chloroplast." },
      { front: "What gas is released?", back: "Oxygen." },
    ],
  });
}

function makeService(reply: string) {
  const adapter = new JsonAdapter(reply);
  const service = createStudyNotesService(
    new AIClient(adapter, { maxRetries: 0, timeoutMs: 5000 }),
  );
  return { service, adapter };
}

const MATERIAL = "Photosynthesis happens in the chloroplast. Plants release oxygen.";

describe("StudyNotesService", () => {
  it("generates valid structured notes", async () => {
    const { service } = makeService(validNotesJson());
    const notes = await service.generateNotes({ material: MATERIAL });
    expect(notes.title).toBe("Photosynthesis");
    expect(notes.summary.length).toBeGreaterThan(0);
    expect(notes.sections).toHaveLength(2);
    expect(notes.sections[0].points.length).toBeGreaterThan(0);
    expect(notes.keyTerms).toHaveLength(2);
  });

  it("generates valid structured flashcards", async () => {
    const { service } = makeService(validFlashcardsJson());
    const flashcards = await service.generateFlashcards({ material: MATERIAL });
    expect(flashcards.title).toBe("Photosynthesis");
    expect(flashcards.cards).toHaveLength(2);
    expect(flashcards.cards[0].front.length).toBeGreaterThan(0);
    expect(flashcards.cards[0].back.length).toBeGreaterThan(0);
  });

  it("includes the study material in the notes prompt", async () => {
    const { service, adapter } = makeService(validNotesJson());
    await service.generateNotes({ material: MATERIAL });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain(MATERIAL);
  });

  it("includes the optional topic in the notes prompt", async () => {
    const { service, adapter } = makeService(validNotesJson());
    await service.generateNotes({ material: MATERIAL, topic: "Biology" });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("Biology");
  });

  it("includes the study material and flashcard count in the flashcards prompt", async () => {
    const { service, adapter } = makeService(validFlashcardsJson());
    await service.generateFlashcards({ material: MATERIAL, count: 15 });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain(MATERIAL);
    expect(prompt).toContain("15");
  });

  it("applies the default flashcard count when omitted", async () => {
    const { service, adapter } = makeService(validFlashcardsJson());
    await service.generateFlashcards({ material: MATERIAL });
    const messages = adapter.lastRequest?.messages;
    const prompt = Array.isArray(messages) ? (messages[0] as { content?: string }).content : "";
    expect(prompt).toContain("10");
  });

  it("passes through model and temperature", async () => {
    const { service, adapter } = makeService(validNotesJson());
    await service.generateNotes({ material: MATERIAL, model: "custom-model", temperature: 0.3 });
    expect(adapter.lastRequest?.model).toBe("custom-model");
    expect(adapter.lastRequest?.temperature).toBe(0.3);
  });

  it("always sends the notes system prompt", async () => {
    const { service, adapter } = makeService(validNotesJson());
    await service.generateNotes({ material: MATERIAL });
    expect(adapter.lastRequest?.systemPrompt).toContain("AI Study Buddy notes writer");
  });

  it("always sends the flashcards system prompt", async () => {
    const { service, adapter } = makeService(validFlashcardsJson());
    await service.generateFlashcards({ material: MATERIAL });
    expect(adapter.lastRequest?.systemPrompt).toContain("AI Study Buddy flashcard creator");
  });

  it("throws validation_error on malformed structured output", async () => {
    const { service } = makeService("this is not json");
    await expect(service.generateNotes({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when notes have no sections", async () => {
    const { service } = makeService(
      JSON.stringify({ title: "X", summary: "S", sections: [], keyTerms: [] }),
    );
    await expect(service.generateNotes({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a section has no points", async () => {
    const { service } = makeService(
      JSON.stringify({
        title: "X",
        summary: "S",
        sections: [{ heading: "H", points: [] }],
        keyTerms: [],
      }),
    );
    await expect(service.generateNotes({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a key term has an empty definition", async () => {
    const { service } = makeService(
      JSON.stringify({
        title: "X",
        summary: "S",
        sections: [{ heading: "H", points: ["P"] }],
        keyTerms: [{ term: "T", definition: "" }],
      }),
    );
    await expect(service.generateNotes({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when flashcards are empty", async () => {
    const { service } = makeService(JSON.stringify({ title: "X", cards: [] }));
    await expect(service.generateFlashcards({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a flashcard front is empty", async () => {
    const { service } = makeService(
      JSON.stringify({ title: "X", cards: [{ front: "", back: "B" }] }),
    );
    await expect(service.generateFlashcards({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });

  it("throws validation_error when a flashcard back is empty", async () => {
    const { service } = makeService(
      JSON.stringify({ title: "X", cards: [{ front: "F", back: "" }] }),
    );
    await expect(service.generateFlashcards({ material: MATERIAL })).rejects.toMatchObject({
      code: "validation_error",
    });
  });
});

describe("notesSchema", () => {
  it("rejects an empty title", () => {
    const result = notesSchema.safeParse({
      title: "",
      summary: "S",
      sections: [{ heading: "H", points: ["P"] }],
      keyTerms: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty summary", () => {
    const result = notesSchema.safeParse({
      title: "T",
      summary: "",
      sections: [{ heading: "H", points: ["P"] }],
      keyTerms: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty section heading", () => {
    const result = notesSchema.safeParse({
      title: "T",
      summary: "S",
      sections: [{ heading: "", points: ["P"] }],
      keyTerms: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty point", () => {
    const result = notesSchema.safeParse({
      title: "T",
      summary: "S",
      sections: [{ heading: "H", points: ["P", ""] }],
      keyTerms: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty key-term definition", () => {
    const result = notesSchema.safeParse({
      title: "T",
      summary: "S",
      sections: [{ heading: "H", points: ["P"] }],
      keyTerms: [{ term: "T", definition: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("accepts notes without key terms", () => {
    const result = notesSchema.safeParse({
      title: "T",
      summary: "S",
      sections: [{ heading: "H", points: ["P"] }],
      keyTerms: [],
    });
    expect(result.success).toBe(true);
  });
});

describe("flashcardsSchema", () => {
  it("rejects duplicate flashcard fronts", () => {
    const result = flashcardsSchema.safeParse({
      title: "T",
      cards: [
        { front: "Same question", back: "A" },
        { front: "same question", back: "B" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects more than thirty cards", () => {
    const cards = Array.from({ length: 31 }, (_, index) => ({
      front: `Front ${index}`,
      back: "Back",
    }));
    const result = flashcardsSchema.safeParse({ title: "T", cards });
    expect(result.success).toBe(false);
  });

  it("accepts a valid flashcard set", () => {
    const result = flashcardsSchema.safeParse({
      title: "T",
      cards: [{ front: "F", back: "B" }],
    });
    expect(result.success).toBe(true);
  });
});