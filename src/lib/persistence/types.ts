import type { TutorMessage } from "@/lib/ai/services/tutor";

/**
 * Pure persistence DTO types (Milestone 9).
 *
 * This module is CLIENT-SAFE: it contains only type declarations (no runtime
 * code, no zod, no server imports). Client Components import these types
 * directly; the zod validation schemas live in `validation.ts` (server-side).
 */

/** The four supported study-material kinds. */
export type StudyMaterialType = "notes" | "flashcards" | "explanation" | "pasted_material";

/** Full study-material DTO returned to clients (content parsed by type). */
export interface StudyMaterialDTO {
  id: string;
  title: string;
  type: StudyMaterialType;
  /** Structured object for notes/flashcards/explanation; raw string for pasted_material. */
  content: unknown;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight study-material DTO used by list views (no content). */
export interface StudyMaterialSummaryDTO {
  id: string;
  title: string;
  type: StudyMaterialType;
  updatedAt: string;
}

/** Full chat-session DTO returned to clients. */
export interface ChatSessionDTO {
  id: string;
  title: string;
  context: string;
  topic: string;
  messages: TutorMessage[];
  createdAt: string;
  updatedAt: string;
}

/** Lightweight chat-session DTO used by list views (no messages/context). */
export interface ChatSessionSummaryDTO {
  id: string;
  title: string;
  updatedAt: string;
}