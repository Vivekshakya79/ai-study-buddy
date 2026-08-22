import { z } from "zod";
import { notesSchema, flashcardsSchema } from "@/lib/ai/services/study-notes";
import { explanationSchema } from "@/lib/ai/services/explainer";
import { tutorMessageSchema } from "@/lib/ai/validation";
import {
  CHAT_CONTEXT_MAX_LENGTH,
  CHAT_MESSAGES_MAX,
  CONTENT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  TOPIC_MAX_LENGTH,
} from "./limits";
import type { StudyMaterialType } from "./types";

/**
 * Strict server-side validation for persistence inputs (Milestone 9).
 *
 * No arbitrary JSON blobs: every saved study material is validated against the
 * exact M6/M7 structured schemas (notes/flashcards/explanation) or the bounded
 * pasted-material string. Chat sessions reuse the existing Tutor message
 * schema and respect the same context limit as the AI layer.
 */

const titleSchema = z.string().trim().min(1).max(TITLE_MAX_LENGTH);

export const studyMaterialTypeSchema = z.enum([
  "notes",
  "flashcards",
  "explanation",
  "pasted_material",
]);

/**
 * Create input for a study material. `title` is optional — when omitted the
 * server derives it from the validated content (see `deriveStudyMaterialTitle`).
 */
export const studyMaterialCreateSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("notes"),
    title: titleSchema.optional(),
    content: notesSchema,
  }),
  z.object({
    type: z.literal("flashcards"),
    title: titleSchema.optional(),
    content: flashcardsSchema,
  }),
  z.object({
    type: z.literal("explanation"),
    title: titleSchema.optional(),
    content: explanationSchema,
  }),
  z.object({
    type: z.literal("pasted_material"),
    title: titleSchema.optional(),
    content: z.string().trim().min(1).max(CONTENT_MAX_LENGTH),
  }),
]);

export type StudyMaterialCreateInput = z.infer<typeof studyMaterialCreateSchema>;

/** Create input for a chat session (messages optional — sessions start empty). */
export const chatSessionCreateSchema = z.object({
  title: titleSchema.optional(),
  context: z.string().trim().min(1).max(CHAT_CONTEXT_MAX_LENGTH),
  topic: z.string().trim().max(TOPIC_MAX_LENGTH).optional(),
  messages: z.array(tutorMessageSchema).max(CHAT_MESSAGES_MAX).optional(),
});

export type ChatSessionCreateInput = z.infer<typeof chatSessionCreateSchema>;

/** Update input for a chat session — at least one field must be present. */
export const chatSessionUpdateSchema = z
  .object({
    title: titleSchema.optional(),
    context: z.string().trim().min(1).max(CHAT_CONTEXT_MAX_LENGTH).optional(),
    topic: z.string().trim().max(TOPIC_MAX_LENGTH).optional(),
    messages: z.array(tutorMessageSchema).max(CHAT_MESSAGES_MAX).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

export type ChatSessionUpdateInput = z.infer<typeof chatSessionUpdateSchema>;

/**
 * Derives a display title from validated study-material content. Used when the
 * client omits `title`, so the stored title always matches the content.
 */
export function deriveStudyMaterialTitle(
  type: StudyMaterialType,
  content: unknown,
): string {
  switch (type) {
    case "notes":
      return (content as { title: string }).title;
    case "flashcards":
      return (content as { title: string }).title;
    case "explanation":
      return (content as { concept: string }).concept;
    case "pasted_material": {
      const trimmed = (content as string).trim();
      return trimmed.slice(0, TITLE_MAX_LENGTH) || "Pasted material";
    }
  }
}

/** Derives a chat-session title from the optional topic. */
export function deriveChatSessionTitle(topic?: string): string {
  const trimmed = topic?.trim();
  if (trimmed) return trimmed.slice(0, TITLE_MAX_LENGTH);
  return "Chat with notes";
}