import type { NextRequest } from "next/server";
import { flashcardsRequestSchema } from "@/lib/ai/validation";
import { createActiveAdapter } from "@/lib/ai/registry";
import { AIClient } from "@/lib/ai/client";
import { createStudyNotesService } from "@/lib/ai/services/study-notes";
import { AIError, httpStatusForErrorCode, isAIError } from "@/lib/ai/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI Flashcards endpoint (Milestone 6).
 *
 * Thin server wrapper: validate → wire the active provider into the service →
 * return the strictly validated flashcards as JSON. All provider concerns stay
 * behind the AI Client; all flashcard domain logic stays in the
 * StudyNotesService.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError({ code: "invalid_request", message: "Request body must be valid JSON." }, 400);
  }

  const parsed = flashcardsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError({ code: "invalid_request", message: "Invalid request body." }, 400);
  }

  const { material, topic, count, model, temperature } = parsed.data;

  try {
    const adapter = await createActiveAdapter();
    const client = new AIClient(adapter);
    const service = createStudyNotesService(client);
    const flashcards = await service.generateFlashcards({
      material,
      topic,
      count,
      model,
      temperature,
    });
    return Response.json({ flashcards });
  } catch (error) {
    const aiError = toAIError(error);
    return jsonError(
      { code: aiError.code, message: aiError.message },
      httpStatusForErrorCode(aiError.code),
    );
  }
}

function jsonError(payload: { code: string; message: string }, status: number): Response {
  return Response.json({ error: payload }, { status });
}

function toAIError(error: unknown): AIError {
  if (isAIError(error)) return error;
  return new AIError({
    code: "unknown",
    message: "An unexpected error occurred while contacting the AI provider.",
    cause: error,
  });
}