import { describe, expect, it } from "vitest";
import { createInMemoryDatabase } from "@/lib/persistence/db";
import { PersistenceError } from "@/lib/persistence/errors";
import { createChatSessionService, createStudyMaterialService } from "@/lib/persistence/service";

const OWNER_A = "a".repeat(64);
const OWNER_B = "b".repeat(64);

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

describe("StudyMaterialService", () => {
  it("creates a material with a derived title and round-tripped content", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const material = await service.create(OWNER_A, { type: "notes", content: validNotes });

    expect(material.title).toBe("Quadratic Equations");
    expect(material.type).toBe("notes");
    expect(material.content).toEqual(validNotes);
    expect(material.id).toBeTruthy();
    expect(material.createdAt).toBeTruthy();
  });

  it("honors an explicit title", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const material = await service.create(OWNER_A, {
      type: "flashcards",
      title: "My custom title",
      content: validFlashcards,
    });
    expect(material.title).toBe("My custom title");
  });

  it("stores pasted material as raw text", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const material = await service.create(OWNER_A, { type: "pasted_material", content: "Raw text" });
    expect(material.content).toBe("Raw text");
  });

  it("lists summaries without content", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    await service.create(OWNER_A, { type: "notes", content: validNotes });
    const list = await service.list(OWNER_A);
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual({
      id: expect.any(String),
      title: "Quadratic Equations",
      type: "notes",
      updatedAt: expect.any(String),
    });
    expect("content" in list[0]).toBe(false);
  });

  it("isolates lists by owner", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    await service.create(OWNER_A, { type: "notes", content: validNotes });
    expect(await service.list(OWNER_B)).toEqual([]);
  });

  it("gets a material with exact structured content", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { type: "notes", content: validNotes });
    const fetched = await service.get(OWNER_A, created.id);
    expect(fetched.content).toEqual(validNotes);
  });

  it("throws not_found for another owner's material", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { type: "notes", content: validNotes });
    await expect(service.get(OWNER_B, created.id)).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("throws not_found for an unknown id", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    await expect(service.get(OWNER_A, "missing")).rejects.toBeInstanceOf(PersistenceError);
  });

  it("removes a material and throws not_found on a second remove", async () => {
    const service = createStudyMaterialService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { type: "notes", content: validNotes });
    await service.remove(OWNER_A, created.id);
    await expect(service.get(OWNER_A, created.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(service.remove(OWNER_A, created.id)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("ChatSessionService", () => {
  it("creates a session with a derived title and round-tripped messages", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const messages = [
      { role: "user" as const, content: "Explain step one" },
      { role: "assistant" as const, content: "Here is the explanation." },
    ];
    const session = await service.create(OWNER_A, {
      context: "Study material",
      topic: "Algebra",
      messages,
    });

    expect(session.title).toBe("Algebra");
    expect(session.context).toBe("Study material");
    expect(session.messages).toEqual(messages);
  });

  it("falls back to the default title without a topic", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const session = await service.create(OWNER_A, { context: "Study material" });
    expect(session.title).toBe("Chat with notes");
    expect(session.messages).toEqual([]);
  });

  it("lists summaries without messages or context", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    await service.create(OWNER_A, { context: "Study material", topic: "Algebra" });
    const list = await service.list(OWNER_A);
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual({
      id: expect.any(String),
      title: "Algebra",
      updatedAt: expect.any(String),
    });
    expect("messages" in list[0]).toBe(false);
    expect("context" in list[0]).toBe(false);
  });

  it("updates messages and returns the new state", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { context: "Study material" });
    const messages = [{ role: "user" as const, content: "One more question" }];
    const updated = await service.update(OWNER_A, created.id, { messages });
    expect(updated.messages).toEqual(messages);
  });

  it("throws not_found when updating another owner's session", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { context: "Study material" });
    await expect(service.update(OWNER_B, created.id, { topic: "Hijack" })).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("throws not_found when getting another owner's session", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { context: "Study material" });
    await expect(service.get(OWNER_B, created.id)).rejects.toMatchObject({ code: "not_found" });
  });

  it("removes a session and throws not_found on a second remove", async () => {
    const service = createChatSessionService(createInMemoryDatabase());
    const created = await service.create(OWNER_A, { context: "Study material" });
    await service.remove(OWNER_A, created.id);
    await expect(service.get(OWNER_A, created.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(service.remove(OWNER_A, created.id)).rejects.toMatchObject({ code: "not_found" });
  });
});