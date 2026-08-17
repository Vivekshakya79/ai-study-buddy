import { z } from "zod";
import { AIClient } from "@/lib/ai/client";

/**
 * AI Study Buddy Notes & Flashcards — the third feature-level AI service.
 *
 * Domain logic lives HERE (prompts, strict response schemas, DTOs) and nowhere
 * else. The service depends ONLY on the provider-agnostic `AIClient` and uses
 * its existing structured-output path (`generateStructured`) — it never
 * touches provider SDKs, adapters, or configuration directly.
 *
 *   Feature → StudyNotesService → AIClient.generateStructured → ProviderAdapter → Provider
 */

/** Maximum length of the study material a student can submit. */
export const STUDY_MATERIAL_MAX_LENGTH = 8_000;

/** Default number of flashcards when the request omits `count`. */
export const FLASHCARD_DEFAULT_COUNT = 10;

/** Bounds for the flashcard count (the API accepts 1–30; the UI exposes 5/10/15/20). */
export const FLASHCARD_COUNT_MIN = 1;
export const FLASHCARD_COUNT_MAX = 30;

/** Bounds for generated notes structure (keeps responses focused and bounded). */
export const NOTES_SECTIONS_MAX = 12;
export const KEY_TERMS_MAX = 12;

/** Request to generate study notes from supplied material. */
export interface NotesRequest {
  material: string;
  topic?: string;
  model?: string;
  temperature?: number;
}

/** Request to generate flashcards from supplied material. */
export interface FlashcardsRequest {
  material: string;
  topic?: string;
  count?: number;
  model?: string;
  temperature?: number;
}

/**
 * Strict notes response schema. The model's output is validated against this
 * before it can reach the UI:
 * - non-empty title and summary
 * - at least one section, each with a non-empty heading and at least one point
 * - key terms (optional) with non-empty term and definition
 * Malformed output is never silently repaired — `generateStructured` retries,
 * then surfaces a structured `validation_error`.
 */
export const notesSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(2000),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(200),
        points: z.array(z.string().min(1).max(500)).min(1).max(12),
      }),
    )
    .min(1)
    .max(NOTES_SECTIONS_MAX),
  keyTerms: z
    .array(
      z.object({
        term: z.string().min(1).max(100),
        definition: z.string().min(1).max(300),
      }),
    )
    .min(0)
    .max(KEY_TERMS_MAX),
});

/**
 * Strict flashcards response schema:
 * - non-empty title
 * - at least one card with non-empty front and back
 * - no duplicate fronts (deduplicated case-insensitively)
 */
export const flashcardsSchema = z.object({
  title: z.string().min(1).max(200),
  cards: z
    .array(
      z.object({
        front: z.string().min(1).max(500),
        back: z.string().min(1).max(1000),
      }),
    )
    .min(1)
    .max(FLASHCARD_COUNT_MAX)
    .refine(
      (cards) =>
        new Set(cards.map((card) => card.front.trim().toLowerCase())).size ===
        cards.length,
      { message: "Flashcard fronts must be unique." },
    ),
});

/** A single generated notes section. */
export type NotesSection = z.infer<typeof notesSchema>["sections"][number];

/** A single generated key term. */
export type KeyTerm = z.infer<typeof notesSchema>["keyTerms"][number];

/** Generated study notes, strictly validated before reaching the UI. */
export type StudyNotes = z.infer<typeof notesSchema>;

/** A single generated flashcard. */
export type Flashcard = z.infer<typeof flashcardsSchema>["cards"][number];

/** Generated flashcards, strictly validated before reaching the UI. */
export type StudyFlashcards = z.infer<typeof flashcardsSchema>;

const NOTES_SYSTEM_PROMPT = `You are the AI Study Buddy notes writer. You turn a student's study material into clear, well-organized study notes that help them review and remember.

Rules:
- Base ALL content strictly on the supplied study material. Do not invent facts, formulas, or examples that are not supported by the material.
- The optional topic is only contextual focus — never a substitute for the material.
- Write a concise summary, then organize the material into sections with short bullet points.
- Include a few key terms with brief definitions when the material defines them.
- Keep every heading, point, term, and definition non-empty.
- Return ONLY valid JSON matching the requested structure — no text outside the JSON object.`;

const FLASHCARDS_SYSTEM_PROMPT = `You are the AI Study Buddy flashcard creator. You turn a student's study material into simple, effective flashcards for active recall.

Rules:
- Base ALL content strictly on the supplied study material. Do not invent facts, formulas, or examples that are not supported by the material.
- The optional topic is only contextual focus — never a substitute for the material.
- Each card has a short front (the prompt or question) and a back (the answer or explanation).
- Fronts must be distinct from one another — no duplicate cards.
- Keep every front and back non-empty.
- Return ONLY valid JSON matching the requested structure — no text outside the JSON object.`;

export class StudyNotesService {
  private readonly client: AIClient;

  constructor(client: AIClient) {
    this.client = client;
  }

  /** Generates strictly validated study notes from the supplied material. */
  async generateNotes(request: NotesRequest): Promise<StudyNotes> {
    return this.client.generateStructured(
      {
        systemPrompt: NOTES_SYSTEM_PROMPT,
        messages: [
          { role: "user", content: this.buildNotesPrompt(request.material, request.topic) },
        ],
        model: request.model,
        temperature: request.temperature,
      },
      notesSchema,
    );
  }

  /** Generates strictly validated flashcards from the supplied material. */
  async generateFlashcards(request: FlashcardsRequest): Promise<StudyFlashcards> {
    return this.client.generateStructured(
      {
        systemPrompt: FLASHCARDS_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: this.buildFlashcardsPrompt(request.material, request.topic, request.count),
          },
        ],
        model: request.model,
        temperature: request.temperature,
      },
      flashcardsSchema,
    );
  }

  private buildNotesPrompt(material: string, topic?: string): string {
    const focus = topic ? `\nTopic (contextual focus only): "${topic}".` : "";
    return `Write study notes based on the following study material.${focus}

Study material:
"""
${material}
"""

Return ONLY valid JSON matching this exact structure:
{
  "title": string,
  "summary": string,
  "sections": [
    {
      "heading": string,
      "points": [string, ...]
    }
  ],
  "keyTerms": [
    {
      "term": string,
      "definition": string
    }
  ]
}`;
  }

  private buildFlashcardsPrompt(material: string, topic?: string, count?: number): string {
    const focus = topic ? `\nTopic (contextual focus only): "${topic}".` : "";
    const cardCount = count ?? FLASHCARD_DEFAULT_COUNT;
    return `Create ${cardCount} flashcards based on the following study material.${focus}

Study material:
"""
${material}
"""

Return ONLY valid JSON matching this exact structure:
{
  "title": string,
  "cards": [
    {
      "front": string,
      "back": string
    }
  ]
}`;
  }
}

/** Factory — the route wires the active adapter into the client, then the service. */
export function createStudyNotesService(client: AIClient): StudyNotesService {
  return new StudyNotesService(client);
}