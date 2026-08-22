import { describe, expect, it } from "vitest";
import { createInMemoryDatabase } from "@/lib/persistence/db";
import {
  createChatSessionRepository,
  createStudyMaterialRepository,
  type ChatSessionCreateInput,
  type StudyMaterialCreateInput,
} from "@/lib/persistence/repositories";

const OWNER_A = "a".repeat(64);
const OWNER_B = "b".repeat(64);

function makeMaterialInput(
  overrides: Partial<StudyMaterialCreateInput> = {},
): StudyMaterialCreateInput {
  return {
    id: "mat-1",
    ownerId: OWNER_A,
    title: "Quadratic Equations",
    type: "notes",
    content: '{"title":"Quadratic Equations"}',
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeSessionInput(
  overrides: Partial<ChatSessionCreateInput> = {},
): ChatSessionCreateInput {
  return {
    id: "chat-1",
    ownerId: OWNER_A,
    title: "Chat with notes",
    context: "Some study material",
    topic: "",
    messages: "[]",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("SqliteStudyMaterialRepository", () => {
  it("creates and reads back a study material", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    const expected = {
      id: "mat-1",
      owner_id: OWNER_A,
      title: "Quadratic Equations",
      type: "notes" as const,
      content: '{"title":"Quadratic Equations"}',
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
    };
    const created = repo.create(makeMaterialInput());
    expect(created).toEqual(expected);

    const found = repo.findById(OWNER_A, "mat-1");
    expect(found).toEqual(expected);
  });

  it("returns null for an unknown id", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    expect(repo.findById(OWNER_A, "missing")).toBeNull();
  });

  it("isolates rows by owner", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput());
    expect(repo.findById(OWNER_B, "mat-1")).toBeNull();
    expect(repo.listByOwner(OWNER_B)).toEqual([]);
  });

  it("lists only the owner's materials, newest first", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput({ id: "mat-old", updatedAt: "2026-01-01T00:00:00.000Z" }));
    repo.create(makeMaterialInput({ id: "mat-new", updatedAt: "2026-02-01T00:00:00.000Z" }));
    repo.create(makeMaterialInput({ id: "mat-other", ownerId: OWNER_B }));

    const rows = repo.listByOwner(OWNER_A);
    expect(rows.map((row) => row.id)).toEqual(["mat-new", "mat-old"]);
  });

  it("updates whitelisted fields and bumps updated_at", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput());

    const updated = repo.update(OWNER_A, "mat-1", { title: "New title" }, "2026-03-01T00:00:00.000Z");
    expect(updated?.title).toBe("New title");
    expect(updated?.content).toBe('{"title":"Quadratic Equations"}');
    expect(updated?.updated_at).toBe("2026-03-01T00:00:00.000Z");
  });

  it("returns null when updating another owner's material", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput());
    expect(repo.update(OWNER_B, "mat-1", { title: "Hijack" }, "2026-03-01T00:00:00.000Z")).toBeNull();
  });

  it("returns the current row when there is nothing to update", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput());
    const updated = repo.update(OWNER_A, "mat-1", {}, "2026-03-01T00:00:00.000Z");
    expect(updated?.title).toBe("Quadratic Equations");
  });

  it("deletes only the owner's material", () => {
    const repo = createStudyMaterialRepository(createInMemoryDatabase());
    repo.create(makeMaterialInput());
    expect(repo.delete(OWNER_B, "mat-1")).toBe(false);
    expect(repo.findById(OWNER_A, "mat-1")).not.toBeNull();
    expect(repo.delete(OWNER_A, "mat-1")).toBe(true);
    expect(repo.findById(OWNER_A, "mat-1")).toBeNull();
  });
});

describe("SqliteChatSessionRepository", () => {
  it("creates and reads back a chat session", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    const expected = {
      id: "chat-1",
      owner_id: OWNER_A,
      title: "Chat with notes",
      context: "Some study material",
      topic: "",
      messages: "[]",
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
    };
    const created = repo.create(makeSessionInput());
    expect(created).toEqual(expected);

    const found = repo.findById(OWNER_A, "chat-1");
    expect(found).toEqual(expected);
  });

  it("returns null for an unknown id", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    expect(repo.findById(OWNER_A, "missing")).toBeNull();
  });

  it("isolates rows by owner", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput());
    expect(repo.findById(OWNER_B, "chat-1")).toBeNull();
    expect(repo.listByOwner(OWNER_B)).toEqual([]);
  });

  it("lists only the owner's sessions, newest first", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput({ id: "chat-old", updatedAt: "2026-01-01T00:00:00.000Z" }));
    repo.create(makeSessionInput({ id: "chat-new", updatedAt: "2026-02-01T00:00:00.000Z" }));
    repo.create(makeSessionInput({ id: "chat-other", ownerId: OWNER_B }));

    const rows = repo.listByOwner(OWNER_A);
    expect(rows.map((row) => row.id)).toEqual(["chat-new", "chat-old"]);
  });

  it("updates whitelisted fields and bumps updated_at", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput());

    const updated = repo.update(
      OWNER_A,
      "chat-1",
      { topic: "Algebra", messages: '[{"role":"user","content":"hi"}]' },
      "2026-03-01T00:00:00.000Z",
    );
    expect(updated?.topic).toBe("Algebra");
    expect(updated?.messages).toBe('[{"role":"user","content":"hi"}]');
    expect(updated?.updated_at).toBe("2026-03-01T00:00:00.000Z");
  });

  it("returns null when updating another owner's session", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput());
    expect(repo.update(OWNER_B, "chat-1", { topic: "Hijack" }, "2026-03-01T00:00:00.000Z")).toBeNull();
  });

  it("returns the current row when there is nothing to update", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput());
    const updated = repo.update(OWNER_A, "chat-1", {}, "2026-03-01T00:00:00.000Z");
    expect(updated?.title).toBe("Chat with notes");
  });

  it("deletes only the owner's session", () => {
    const repo = createChatSessionRepository(createInMemoryDatabase());
    repo.create(makeSessionInput());
    expect(repo.delete(OWNER_B, "chat-1")).toBe(false);
    expect(repo.findById(OWNER_A, "chat-1")).not.toBeNull();
    expect(repo.delete(OWNER_A, "chat-1")).toBe(true);
    expect(repo.findById(OWNER_A, "chat-1")).toBeNull();
  });
});