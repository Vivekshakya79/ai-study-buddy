import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { TutorMessage } from "@/lib/ai/services/tutor";
import { PersistenceError } from "./errors";
import {
  createChatSessionRepository,
  createStudyMaterialRepository,
  type ChatSessionRecord,
  type ChatSessionRepository,
  type StudyMaterialRecord,
  type StudyMaterialRepository,
} from "./repositories";
import type {
  ChatSessionDTO,
  ChatSessionSummaryDTO,
  StudyMaterialDTO,
  StudyMaterialSummaryDTO,
  StudyMaterialType,
} from "./types";
import {
  deriveChatSessionTitle,
  deriveStudyMaterialTitle,
  type ChatSessionCreateInput,
  type ChatSessionUpdateInput,
  type StudyMaterialCreateInput,
} from "./validation";

/**
 * Persistence services (Milestone 9).
 *
 * The service layer owns serialization (structured content is stored as JSON
 * text, pasted material as raw text), derives titles when the client omits
 * them, and translates repository results into DTOs. It throws
 * `PersistenceError` (not_found / invalid_request / storage_error) which API
 * routes map to HTTP statuses.
 *
 * SERVER-SIDE ONLY — never import this module from a Client Component.
 */

function serializeContent(type: StudyMaterialType, content: unknown): string {
  return type === "pasted_material" ? (content as string) : JSON.stringify(content);
}

function parseContent(type: StudyMaterialType, content: string): unknown {
  if (type === "pasted_material") return content;
  try {
    return JSON.parse(content) as unknown;
  } catch {
    throw new PersistenceError("storage_error", "Stored study material could not be read.");
  }
}

function parseMessages(messages: string): TutorMessage[] {
  try {
    return JSON.parse(messages) as TutorMessage[];
  } catch {
    throw new PersistenceError("storage_error", "Stored chat session could not be read.");
  }
}

export class StudyMaterialService {
  private readonly repo: StudyMaterialRepository;

  constructor(repo: StudyMaterialRepository) {
    this.repo = repo;
  }

  async create(ownerId: string, input: StudyMaterialCreateInput): Promise<StudyMaterialDTO> {
    const now = new Date().toISOString();
    const record = this.repo.create({
      id: randomUUID(),
      ownerId,
      title: input.title ?? deriveStudyMaterialTitle(input.type, input.content),
      type: input.type,
      content: serializeContent(input.type, input.content),
      createdAt: now,
      updatedAt: now,
    });
    return this.toDTO(record);
  }

  async list(ownerId: string): Promise<StudyMaterialSummaryDTO[]> {
    return this.repo.listByOwner(ownerId).map((record) => ({
      id: record.id,
      title: record.title,
      type: record.type,
      updatedAt: record.updated_at,
    }));
  }

  async get(ownerId: string, id: string): Promise<StudyMaterialDTO> {
    const record = this.repo.findById(ownerId, id);
    if (!record) {
      throw new PersistenceError("not_found", `Study material ${id} not found.`);
    }
    return this.toDTO(record);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = this.repo.delete(ownerId, id);
    if (!removed) {
      throw new PersistenceError("not_found", `Study material ${id} not found.`);
    }
  }

  private toDTO(record: StudyMaterialRecord): StudyMaterialDTO {
    return {
      id: record.id,
      title: record.title,
      type: record.type,
      content: parseContent(record.type, record.content),
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    };
  }
}

export class ChatSessionService {
  private readonly repo: ChatSessionRepository;

  constructor(repo: ChatSessionRepository) {
    this.repo = repo;
  }

  async create(ownerId: string, input: ChatSessionCreateInput): Promise<ChatSessionDTO> {
    const now = new Date().toISOString();
    const record = this.repo.create({
      id: randomUUID(),
      ownerId,
      title: input.title ?? deriveChatSessionTitle(input.topic),
      context: input.context,
      topic: input.topic ?? "",
      messages: JSON.stringify(input.messages ?? []),
      createdAt: now,
      updatedAt: now,
    });
    return this.toDTO(record);
  }

  async list(ownerId: string): Promise<ChatSessionSummaryDTO[]> {
    return this.repo.listByOwner(ownerId).map((record) => ({
      id: record.id,
      title: record.title,
      updatedAt: record.updated_at,
    }));
  }

  async get(ownerId: string, id: string): Promise<ChatSessionDTO> {
    const record = this.repo.findById(ownerId, id);
    if (!record) {
      throw new PersistenceError("not_found", `Chat session ${id} not found.`);
    }
    return this.toDTO(record);
  }

  async update(
    ownerId: string,
    id: string,
    input: ChatSessionUpdateInput,
  ): Promise<ChatSessionDTO> {
    const fields: {
      title?: string;
      context?: string;
      topic?: string;
      messages?: string;
    } = {};
    if (input.title !== undefined) fields.title = input.title;
    if (input.context !== undefined) fields.context = input.context;
    if (input.topic !== undefined) fields.topic = input.topic;
    if (input.messages !== undefined) fields.messages = JSON.stringify(input.messages);
    const record = this.repo.update(ownerId, id, fields, new Date().toISOString());
    if (!record) {
      throw new PersistenceError("not_found", `Chat session ${id} not found.`);
    }
    return this.toDTO(record);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = this.repo.delete(ownerId, id);
    if (!removed) {
      throw new PersistenceError("not_found", `Chat session ${id} not found.`);
    }
  }

  private toDTO(record: ChatSessionRecord): ChatSessionDTO {
    return {
      id: record.id,
      title: record.title,
      context: record.context,
      topic: record.topic,
      messages: parseMessages(record.messages),
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    };
  }
}

/** Creates a study-material service (defaults to the shared database). */
export function createStudyMaterialService(db?: DatabaseSync): StudyMaterialService {
  return new StudyMaterialService(createStudyMaterialRepository(db));
}

/** Creates a chat-session service (defaults to the shared database). */
export function createChatSessionService(db?: DatabaseSync): ChatSessionService {
  return new ChatSessionService(createChatSessionRepository(db));
}