import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore, materialService, chatService } = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn() },
  materialService: {
    create: vi.fn(),
    list: vi.fn(),
    get: vi.fn(),
    remove: vi.fn(),
  },
  chatService: {
    create: vi.fn(),
    list: vi.fn(),
    get: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => cookieStore),
}));

vi.mock("@/lib/persistence/service", () => ({
  createStudyMaterialService: vi.fn(() => materialService),
  createChatSessionService: vi.fn(() => chatService),
}));

import {
  GET as getMaterials,
  POST as postMaterial,
} from "@/app/api/study-materials/route";
import {
  DELETE as deleteMaterial,
  GET as getMaterial,
} from "@/app/api/study-materials/[id]/route";
import {
  GET as getSessions,
  POST as postSession,
} from "@/app/api/chat-sessions/route";
import {
  DELETE as deleteSession,
  GET as getSession,
  PATCH as patchSession,
} from "@/app/api/chat-sessions/[id]/route";

const OWNER = "a".repeat(64);

const validNotes = {
  title: "Quadratic Equations",
  summary: "How to solve quadratic equations.",
  sections: [{ heading: "Formula", points: ["x = (-b ± √(b²-4ac)) / 2a"] }],
  keyTerms: [{ term: "Discriminant", definition: "b² - 4ac" }],
};

function jsonRequest(url: string, method: string, body: unknown): Request {
  return new Request(url, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

describe("POST /api/study-materials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 for malformed JSON", async () => {
    const request = new Request("http://localhost/api/study-materials", {
      method: "POST",
      body: "{not json",
      headers: { "Content-Type": "application/json" },
    });
    const response = await postMaterial(request as never);
    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid body", async () => {
    const response = await postMaterial(
      jsonRequest("http://localhost/api/study-materials", "POST", {
        type: "video",
        content: "x",
      }) as never,
    );
    expect(response.status).toBe(400);
  });

  it("creates a material and sets the owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    materialService.create.mockResolvedValue({
      id: "mat-1",
      title: "Quadratic Equations",
      type: "notes",
      content: validNotes,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    const response = await postMaterial(
      jsonRequest("http://localhost/api/study-materials", "POST", {
        type: "notes",
        content: validNotes,
      }) as never,
    );
    expect(response.status).toBe(201);
    expect(cookieStore.set).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.material.id).toBe("mat-1");
  });
});

describe("GET /api/study-materials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty list when there is no owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const response = await getMaterials();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.materials).toEqual([]);
  });

  it("lists the current owner's materials", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    materialService.list.mockResolvedValue([
      { id: "mat-1", title: "Quadratic Equations", type: "notes", updatedAt: "2026-01-01T00:00:00.000Z" },
    ]);
    const response = await getMaterials();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.materials).toHaveLength(1);
    expect(materialService.list).toHaveBeenCalledWith(OWNER);
  });
});

describe("GET /api/study-materials/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 404 when there is no owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const response = await getMaterial(
      new Request("http://localhost/api/study-materials/mat-1") as never,
      { params: Promise.resolve({ id: "mat-1" }) },
    );
    expect(response.status).toBe(404);
  });

  it("returns the material for the current owner", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    materialService.get.mockResolvedValue({
      id: "mat-1",
      title: "Quadratic Equations",
      type: "notes",
      content: validNotes,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    const response = await getMaterial(
      new Request("http://localhost/api/study-materials/mat-1") as never,
      { params: Promise.resolve({ id: "mat-1" }) },
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.material.id).toBe("mat-1");
    expect(materialService.get).toHaveBeenCalledWith(OWNER, "mat-1");
  });
});

describe("DELETE /api/study-materials/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the material for the current owner", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    materialService.remove.mockResolvedValue(undefined);
    const response = await deleteMaterial(
      new Request("http://localhost/api/study-materials/mat-1", { method: "DELETE" }) as never,
      { params: Promise.resolve({ id: "mat-1" }) },
    );
    expect(response.status).toBe(200);
    expect(materialService.remove).toHaveBeenCalledWith(OWNER, "mat-1");
  });
});

describe("POST /api/chat-sessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 for malformed JSON", async () => {
    const request = new Request("http://localhost/api/chat-sessions", {
      method: "POST",
      body: "{not json",
      headers: { "Content-Type": "application/json" },
    });
    const response = await postSession(request as never);
    expect(response.status).toBe(400);
  });

  it("creates a session and sets the owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    chatService.create.mockResolvedValue({
      id: "chat-1",
      title: "Algebra",
      context: "Study material",
      topic: "Algebra",
      messages: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    const response = await postSession(
      jsonRequest("http://localhost/api/chat-sessions", "POST", {
        context: "Study material",
        topic: "Algebra",
      }) as never,
    );
    expect(response.status).toBe(201);
    expect(cookieStore.set).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.session.id).toBe("chat-1");
  });
});

describe("GET /api/chat-sessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns an empty list when there is no owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const response = await getSessions();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.sessions).toEqual([]);
  });

  it("lists the current owner's sessions", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    chatService.list.mockResolvedValue([
      { id: "chat-1", title: "Algebra", updatedAt: "2026-01-01T00:00:00.000Z" },
    ]);
    const response = await getSessions();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.sessions).toHaveLength(1);
    expect(chatService.list).toHaveBeenCalledWith(OWNER);
  });
});

describe("GET /api/chat-sessions/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 404 when there is no owner cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const response = await getSession(
      new Request("http://localhost/api/chat-sessions/chat-1") as never,
      { params: Promise.resolve({ id: "chat-1" }) },
    );
    expect(response.status).toBe(404);
  });

  it("returns the session for the current owner", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    chatService.get.mockResolvedValue({
      id: "chat-1",
      title: "Algebra",
      context: "Study material",
      topic: "Algebra",
      messages: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    const response = await getSession(
      new Request("http://localhost/api/chat-sessions/chat-1") as never,
      { params: Promise.resolve({ id: "chat-1" }) },
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.session.id).toBe("chat-1");
  });
});

describe("PATCH /api/chat-sessions/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 for an empty update", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    const response = await patchSession(
      jsonRequest("http://localhost/api/chat-sessions/chat-1", "PATCH", {}) as never,
      { params: Promise.resolve({ id: "chat-1" }) },
    );
    expect(response.status).toBe(400);
  });

  it("updates the session for the current owner", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    chatService.update.mockResolvedValue({
      id: "chat-1",
      title: "Algebra",
      context: "Study material",
      topic: "Algebra",
      messages: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    const response = await patchSession(
      jsonRequest("http://localhost/api/chat-sessions/chat-1", "PATCH", {
        topic: "Algebra",
      }) as never,
      { params: Promise.resolve({ id: "chat-1" }) },
    );
    expect(response.status).toBe(200);
    expect(chatService.update).toHaveBeenCalledWith(OWNER, "chat-1", { topic: "Algebra" });
  });
});

describe("DELETE /api/chat-sessions/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the session for the current owner", async () => {
    cookieStore.get.mockReturnValue({ value: OWNER });
    chatService.remove.mockResolvedValue(undefined);
    const response = await deleteSession(
      new Request("http://localhost/api/chat-sessions/chat-1", { method: "DELETE" }) as never,
      { params: Promise.resolve({ id: "chat-1" }) },
    );
    expect(response.status).toBe(200);
    expect(chatService.remove).toHaveBeenCalledWith(OWNER, "chat-1");
  });
});