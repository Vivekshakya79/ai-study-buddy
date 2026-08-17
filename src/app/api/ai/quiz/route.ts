import type { NextRequest } from "next/server";
import { quizRequestSchema } from "@/lib/ai/validation";
import { createActiveAdapter } from "@/lib/ai/registry";
import { AIClient } from "@/lib/ai/client";
import { createQuizService } from "@/lib/ai/services/quiz";
import { AIError, httpStatusForErrorCode, isAIError } from "@/lib/ai/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI Quiz endpoint (Milestone 5).
 *
 * Thin server wrapper: validate → wire the active provider into the service →
 * return the strictly validated quiz as JSON. All provider concerns stay
 * behind the AI Client; all quiz domain logic stays in the QuizService.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError({ code: "invalid_request", message: "Request body must be valid JSON." }, 400);
  }

  const parsed = quizRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError({ code: "invalid_request", message: "Invalid request body." }, 400);
  }

  const { topic, difficulty, questionCount, model, temperature } = parsed.data;

  try {
    const adapter = await createActiveAdapter();
    const client = new AIClient(adapter);
    const service = createQuizService(client);
    const quiz = await service.generateQuiz({
      topic,
      difficulty,
      questionCount,
      model,
      temperature,
    });
    return Response.json({ quiz });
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