import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { StudyMaterialType } from "./types";
import { getDatabase } from "./db";

/**
 * SQLite repositories (Milestone 9).
 *
 * Repositories are the ONLY layer that touches SQL. They store opaque strings
 * (the service layer owns serialization) and every query is scoped by
 * `owner_id` so one anonymous browser can never read or mutate another's data.
 *
 * SERVER-SIDE ONLY — never import this module from a Client Component.
 */

/** Row shape for the `study_materials` table. */
export interface StudyMaterialRecord {
  id: string;
  owner_id: string;
  title: string;
  type: StudyMaterialType;
  content: string;
  created_at: string;
  updated_at: string;
}

/** Row shape for the `chat_sessions` table. */
export interface ChatSessionRecord {
  id: string;
  owner_id: string;
  title: string;
  context: string;
  topic: string;
  messages: string;
  created_at: string;
  updated_at: string;
}

/** Input for inserting a study-material row. */
export interface StudyMaterialCreateInput {
  id: string;
  ownerId: string;
  title: string;
  type: StudyMaterialType;
  content: string;
  createdAt: string;
  updatedAt: string;
}

/** Whitelisted, updatable study-material columns (no arbitrary SQL). */
export interface StudyMaterialUpdateFields {
  title?: string;
  content?: string;
}

/** Input for inserting a chat-session row. */
export interface ChatSessionCreateInput {
  id: string;
  ownerId: string;
  title: string;
  context: string;
  topic: string;
  messages: string;
  createdAt: string;
  updatedAt: string;
}

/** Whitelisted, updatable chat-session columns (no arbitrary SQL). */
export interface ChatSessionUpdateFields {
  title?: string;
  context?: string;
  topic?: string;
  messages?: string;
}

export interface StudyMaterialRepository {
  create(input: StudyMaterialCreateInput): StudyMaterialRecord;
  findById(ownerId: string, id: string): StudyMaterialRecord | null;
  listByOwner(ownerId: string): StudyMaterialRecord[];
  update(
    ownerId: string,
    id: string,
    fields: StudyMaterialUpdateFields,
    updatedAt: string,
  ): StudyMaterialRecord | null;
  delete(ownerId: string, id: string): boolean;
}

export interface ChatSessionRepository {
  create(input: ChatSessionCreateInput): ChatSessionRecord;
  findById(ownerId: string, id: string): ChatSessionRecord | null;
  listByOwner(ownerId: string): ChatSessionRecord[];
  update(
    ownerId: string,
    id: string,
    fields: ChatSessionUpdateFields,
    updatedAt: string,
  ): ChatSessionRecord | null;
  delete(ownerId: string, id: string): boolean;
}

const STUDY_MATERIAL_COLUMNS =
  "id, owner_id, title, type, content, created_at, updated_at";

const CHAT_SESSION_COLUMNS =
  "id, owner_id, title, context, topic, messages, created_at, updated_at";

class SqliteStudyMaterialRepository implements StudyMaterialRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  create(input: StudyMaterialCreateInput): StudyMaterialRecord {
    this.db
      .prepare(
        `INSERT INTO study_materials (id, owner_id, title, type, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.id,
        input.ownerId,
        input.title,
        input.type,
        input.content,
        input.createdAt,
        input.updatedAt,
      );
    return {
      id: input.id,
      owner_id: input.ownerId,
      title: input.title,
      type: input.type,
      content: input.content,
      created_at: input.createdAt,
      updated_at: input.updatedAt,
    };
  }

  findById(ownerId: string, id: string): StudyMaterialRecord | null {
    const row = this.db
      .prepare(
        `SELECT ${STUDY_MATERIAL_COLUMNS} FROM study_materials
         WHERE id = ? AND owner_id = ?`,
      )
      .get(id, ownerId) as StudyMaterialRecord | undefined;
    return row ?? null;
  }

  listByOwner(ownerId: string): StudyMaterialRecord[] {
    return this.db
      .prepare(
        `SELECT ${STUDY_MATERIAL_COLUMNS} FROM study_materials
         WHERE owner_id = ? ORDER BY updated_at DESC`,
      )
      .all(ownerId) as StudyMaterialRecord[];
  }

  update(
    ownerId: string,
    id: string,
    fields: StudyMaterialUpdateFields,
    updatedAt: string,
  ): StudyMaterialRecord | null {
    const sets: string[] = [];
    const values: SQLInputValue[] = [];
    if (fields.title !== undefined) {
      sets.push("title = ?");
      values.push(fields.title);
    }
    if (fields.content !== undefined) {
      sets.push("content = ?");
      values.push(fields.content);
    }
    if (sets.length === 0) {
      // Nothing to change — return the current row if it exists.
      return this.findById(ownerId, id);
    }
    sets.push("updated_at = ?");
    values.push(updatedAt, id, ownerId);
    const result = this.db
      .prepare(
        `UPDATE study_materials SET ${sets.join(", ")}
         WHERE id = ? AND owner_id = ?`,
      )
      .run(...values);
    if (result.changes === 0) return null;
    return this.findById(ownerId, id);
  }

  delete(ownerId: string, id: string): boolean {
    const result = this.db
      .prepare(`DELETE FROM study_materials WHERE id = ? AND owner_id = ?`)
      .run(id, ownerId);
    return result.changes > 0;
  }
}

class SqliteChatSessionRepository implements ChatSessionRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  create(input: ChatSessionCreateInput): ChatSessionRecord {
    this.db
      .prepare(
        `INSERT INTO chat_sessions (id, owner_id, title, context, topic, messages, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.id,
        input.ownerId,
        input.title,
        input.context,
        input.topic,
        input.messages,
        input.createdAt,
        input.updatedAt,
      );
    return {
      id: input.id,
      owner_id: input.ownerId,
      title: input.title,
      context: input.context,
      topic: input.topic,
      messages: input.messages,
      created_at: input.createdAt,
      updated_at: input.updatedAt,
    };
  }

  findById(ownerId: string, id: string): ChatSessionRecord | null {
    const row = this.db
      .prepare(
        `SELECT ${CHAT_SESSION_COLUMNS} FROM chat_sessions
         WHERE id = ? AND owner_id = ?`,
      )
      .get(id, ownerId) as ChatSessionRecord | undefined;
    return row ?? null;
  }

  listByOwner(ownerId: string): ChatSessionRecord[] {
    return this.db
      .prepare(
        `SELECT ${CHAT_SESSION_COLUMNS} FROM chat_sessions
         WHERE owner_id = ? ORDER BY updated_at DESC`,
      )
      .all(ownerId) as ChatSessionRecord[];
  }

  update(
    ownerId: string,
    id: string,
    fields: ChatSessionUpdateFields,
    updatedAt: string,
  ): ChatSessionRecord | null {
    const sets: string[] = [];
    const values: SQLInputValue[] = [];
    if (fields.title !== undefined) {
      sets.push("title = ?");
      values.push(fields.title);
    }
    if (fields.context !== undefined) {
      sets.push("context = ?");
      values.push(fields.context);
    }
    if (fields.topic !== undefined) {
      sets.push("topic = ?");
      values.push(fields.topic);
    }
    if (fields.messages !== undefined) {
      sets.push("messages = ?");
      values.push(fields.messages);
    }
    if (sets.length === 0) {
      // Nothing to change — return the current row if it exists.
      return this.findById(ownerId, id);
    }
    sets.push("updated_at = ?");
    values.push(updatedAt, id, ownerId);
    const result = this.db
      .prepare(
        `UPDATE chat_sessions SET ${sets.join(", ")}
         WHERE id = ? AND owner_id = ?`,
      )
      .run(...values);
    if (result.changes === 0) return null;
    return this.findById(ownerId, id);
  }

  delete(ownerId: string, id: string): boolean {
    const result = this.db
      .prepare(`DELETE FROM chat_sessions WHERE id = ? AND owner_id = ?`)
      .run(id, ownerId);
    return result.changes > 0;
  }
}

/** Creates a study-material repository (defaults to the shared database). */
export function createStudyMaterialRepository(
  db: DatabaseSync = getDatabase(),
): StudyMaterialRepository {
  return new SqliteStudyMaterialRepository(db);
}

/** Creates a chat-session repository (defaults to the shared database). */
export function createChatSessionRepository(
  db: DatabaseSync = getDatabase(),
): ChatSessionRepository {
  return new SqliteChatSessionRepository(db);
}