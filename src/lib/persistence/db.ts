import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Server-only SQLite connection (Milestone 9).
 *
 * Uses Node's built-in `node:sqlite` (DatabaseSync) — zero new dependencies.
 * The schema is initialized idempotently with `CREATE TABLE IF NOT EXISTS`, so
 * this is safe to run on every boot and never destroys existing data.
 *
 * SERVER-SIDE ONLY — never import this module from a Client Component.
 */

/** Directory holding the local SQLite file (git-ignored via `.data/`). */
const DATA_DIR = path.join(process.cwd(), ".data");

/** Database file path; overridable via env for deployments with a writable volume. */
const DB_PATH = process.env.SQLITE_DB_PATH ?? path.join(DATA_DIR, "study-buddy.db");

let db: DatabaseSync | null = null;

/** Returns the shared file-backed database connection (creating it on first use). */
export function getDatabase(): DatabaseSync {
  if (db) return db;
  mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  return db;
}

/**
 * Creates a fresh in-memory database with the schema applied. Used by unit
 * tests so repositories are testable without touching the real database file.
 */
export function createInMemoryDatabase(): DatabaseSync {
  const memoryDb = new DatabaseSync(":memory:");
  initSchema(memoryDb);
  return memoryDb;
}

/** Idempotent schema creation — safe to run repeatedly, never destructive. */
function initSchema(database: DatabaseSync): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS study_materials (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('notes','flashcards','explanation','pasted_material')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_study_materials_owner_updated
      ON study_materials (owner_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS chat_sessions (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      context TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT '',
      messages TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chat_sessions_owner_updated
      ON chat_sessions (owner_id, updated_at DESC);
  `);
}