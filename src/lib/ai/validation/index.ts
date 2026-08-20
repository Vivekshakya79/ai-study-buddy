import { z } from "zod";
import type { AIContentPart, AIMessage } from "@/lib/ai/types";

/**
 * Runtime validation for AI API inputs. Keeps the API boundary safe:
 * malformed requests are rejected before they reach any provider.
 */

export const aiMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1).max(100_000),
}) satisfies z.ZodType<AIMessage>;

export const aiContentPartSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().min(1).max(100_000) }),
  z.object({
    type: z.literal("image"),
    data: z.string().min(1).max(10_000_000),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  }),
]) satisfies z.ZodType<AIContentPart>;

const messagesSchema = z.union([
  z.array(aiMessageSchema).min(1).max(100),
  z.array(z.array(aiContentPartSchema).min(1).max(50)).min(1).max(100),
]);

export const chatRequestSchema = z.object({
  messages: messagesSchema,
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputTokens: z.number().int().min(1).max(100_000).optional(),
  stream: z.boolean().optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/**
 * Tutor-specific API boundary (Milestone 4).
 * Text-only conversation; the service caps history sent to the model.
 */
export const tutorMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(100_000),
});

export const tutorRequestSchema = z.object({
  messages: z.array(tutorMessageSchema).min(1).max(100),
  context: z.string().trim().min(1).max(8_000).optional(),
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputTokens: z.number().int().min(1).max(100_000).optional(),
  stream: z.boolean().optional(),
});

export type TutorRequestInput = z.infer<typeof tutorRequestSchema>;

/**
 * Quiz-specific API boundary (Milestone 5).
 * The generated quiz itself is validated by the strict schema in the
 * QuizService; this schema guards the request that reaches the route.
 */
export const quizDifficultySchema = z.enum(["easy", "medium", "hard"]);

export const quizRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  difficulty: quizDifficultySchema.optional(),
  questionCount: z.number().int().min(1).max(10).optional(),
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
});

export type QuizRequestInput = z.infer<typeof quizRequestSchema>;

/**
 * Notes & Flashcards API boundary (Milestone 6).
 * Study material is REQUIRED (bounded to keep token cost in check); the topic
 * is OPTIONAL and only focuses generation. The generated notes/flashcards
 * themselves are validated by the strict schemas in the StudyNotesService.
 */
export const studyMaterialSchema = z.string().trim().min(1).max(8_000);

export const notesRequestSchema = z.object({
  material: studyMaterialSchema,
  topic: z.string().trim().max(200).optional(),
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
});

export type NotesRequestInput = z.infer<typeof notesRequestSchema>;

export const flashcardsRequestSchema = z.object({
  material: studyMaterialSchema,
  topic: z.string().trim().max(200).optional(),
  count: z.number().int().min(1).max(30).optional(),
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
});

export type FlashcardsRequestInput = z.infer<typeof flashcardsRequestSchema>;

/**
 * Concept Explainer API boundary (Milestone 7).
 * The concept is REQUIRED (trimmed, bounded); the level is OPTIONAL and only
 * tunes the depth. The generated explanation itself is validated by the strict
 * schema in the ConceptExplainerService.
 */
export const explainerLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

export const explainRequestSchema = z.object({
  concept: z.string().trim().min(1).max(200),
  level: explainerLevelSchema.optional(),
  model: z.string().min(1).max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
});

export type ExplainRequestInput = z.infer<typeof explainRequestSchema>;