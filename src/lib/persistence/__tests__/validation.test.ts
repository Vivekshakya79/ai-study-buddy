import { describe, expect, it } from "vitest";
import {
  chatSessionCreateSchema,
  chatSessionUpdateSchema,
  deriveChatSessionTitle,
  deriveStudyMaterialTitle,
  studyMaterialCreateSchema,
} from "@/lib/persistence/validation";
import { CHAT_CONTEXT_MAX_LENGTH, CONTENT_MAX_LENGTH, TITLE_MAX_LENGTH } from "@/lib/persistence/limits";

const validNotes = {
  title: "Quadratic Equations",
  summary: "How to solve quadratic equations.",
  sections: [{ heading: "Formula", points: ["x = (-b ± √(b²-4ac)) / 2a"] }],
  keyTerms: [{ term: "Discriminant", definition: "b² - 4ac" }],
};

const validFlashcards = {
  title: "Algebra Cards",
  cards: [{ front: "What is a variable?", back: "A symbol for an unknown value." }],
};

const validExplanation = {
  concept: "Gravity",
  level: "beginner",
  summary: "Gravity pulls objects toward each other.",
  steps: [
    { title: "Step 1", content: "Every mass attracts every other mass." },
    { title: "Step 2", content: "The pull is stronger with more mass." },
  ],
  examples: [{ problem: "Drop a ball", solution: "It falls to the ground." }],
  commonMistakes: [{ mistake: "No gravity in space", correction: "Gravity exists everywhere." }],
  keyTakeaways: ["Gravity is a force of attraction."],
  relatedConcepts: ["Mass", "Weight"],
};

describe("studyMaterialCreateSchema", () => {
  it("accepts valid notes", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "notes", content: validNotes }).success).toBe(true);
  });

  it("accepts valid flashcards", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "flashcards", content: validFlashcards }).success).toBe(true);
  });

  it("accepts a valid explanation", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "explanation", content: validExplanation }).success).toBe(true);
  });

  it("accepts valid pasted material", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "pasted_material", content: "Some notes" }).success).toBe(true);
  });

  it("rejects an unknown material type", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "video", content: "x" }).success).toBe(false);
  });

  it("rejects an empty title", () => {
    expect(
      studyMaterialCreateSchema.safeParse({ type: "notes", title: "   ", content: validNotes }).success,
    ).toBe(false);
  });

  it("rejects an oversized title", () => {
    expect(
      studyMaterialCreateSchema.safeParse({
        type: "notes",
        title: "x".repeat(TITLE_MAX_LENGTH + 1),
        content: validNotes,
      }).success,
    ).toBe(false);
  });

  it("rejects empty pasted material", () => {
    expect(studyMaterialCreateSchema.safeParse({ type: "pasted_material", content: "   " }).success).toBe(false);
  });

  it("rejects oversized pasted material", () => {
    expect(
      studyMaterialCreateSchema.safeParse({ type: "pasted_material", content: "x".repeat(CONTENT_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });

  it("rejects malformed structured content", () => {
    expect(
      studyMaterialCreateSchema.safeParse({ type: "notes", content: { title: "Missing everything else" } }).success,
    ).toBe(false);
  });
});

describe("chatSessionCreateSchema", () => {
  it("accepts a valid session", () => {
    expect(
      chatSessionCreateSchema.safeParse({
        context: "Study material",
        topic: "Algebra",
        messages: [{ role: "user", content: "Explain step one" }],
      }).success,
    ).toBe(true);
  });

  it("accepts a session without messages", () => {
    expect(chatSessionCreateSchema.safeParse({ context: "Study material" }).success).toBe(true);
  });

  it("rejects an empty context", () => {
    expect(chatSessionCreateSchema.safeParse({ context: "   " }).success).toBe(false);
  });

  it("rejects an oversized context", () => {
    expect(
      chatSessionCreateSchema.safeParse({ context: "x".repeat(CHAT_CONTEXT_MAX_LENGTH + 1) }).success,
    ).toBe(false);
  });

  it("rejects an oversized topic", () => {
    expect(
      chatSessionCreateSchema.safeParse({ context: "ok", topic: "x".repeat(TITLE_MAX_LENGTH + 1) }).success,
    ).toBe(false);
  });

  it("rejects invalid messages", () => {
    expect(
      chatSessionCreateSchema.safeParse({
        context: "ok",
        messages: [{ role: "admin", content: "x" }],
      }).success,
    ).toBe(false);
  });

  it("rejects an oversized message list", () => {
    const messages = Array.from({ length: 101 }, () => ({ role: "user" as const, content: "hi" }));
    expect(chatSessionCreateSchema.safeParse({ context: "ok", messages }).success).toBe(false);
  });
});

describe("chatSessionUpdateSchema", () => {
  it("accepts a partial update", () => {
    expect(chatSessionUpdateSchema.safeParse({ topic: "New topic" }).success).toBe(true);
  });

  it("rejects an empty update", () => {
    expect(chatSessionUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe("deriveStudyMaterialTitle", () => {
  it("uses the notes title", () => {
    expect(deriveStudyMaterialTitle("notes", validNotes)).toBe("Quadratic Equations");
  });

  it("uses the flashcards title", () => {
    expect(deriveStudyMaterialTitle("flashcards", validFlashcards)).toBe("Algebra Cards");
  });

  it("uses the explanation concept", () => {
    expect(deriveStudyMaterialTitle("explanation", validExplanation)).toBe("Gravity");
  });

  it("trims and bounds pasted material", () => {
    expect(deriveStudyMaterialTitle("pasted_material", "  My pasted notes  ")).toBe("My pasted notes");
    expect(deriveStudyMaterialTitle("pasted_material", "x".repeat(TITLE_MAX_LENGTH + 10)).length).toBe(
      TITLE_MAX_LENGTH,
    );
  });

  it("falls back for blank pasted material", () => {
    expect(deriveStudyMaterialTitle("pasted_material", "   ")).toBe("Pasted material");
  });
});

describe("deriveChatSessionTitle", () => {
  it("uses the trimmed topic", () => {
    expect(deriveChatSessionTitle("  Algebra  ")).toBe("Algebra");
  });

  it("falls back when there is no topic", () => {
    expect(deriveChatSessionTitle()).toBe("Chat with notes");
    expect(deriveChatSessionTitle("   ")).toBe("Chat with notes");
  });
});