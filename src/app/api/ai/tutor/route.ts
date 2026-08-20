import type { NextRequest } from "next/server";
import { tutorRequestSchema } from "@/lib/ai/validation";
import { createActiveAdapter } from "@/lib/ai/registry";
import { AIClient } from "@/lib/ai/client";
import { createTutorService } from "@/lib/ai/services/tutor";
import { AIError, httpStatusForErrorCode, isAIError } from "@/lib/ai/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI Tutor endpoint (Milestone 4).
 *
 * Thin server wrapper: validate → wire the active provider into the service →
 * stream (NDJSON) or return a single JSON response. All provider concerns stay
 * behind the AI Client; all domain logic stays in the TutorService.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError({ code: "invalid_request", message: "Request body must be valid JSON." }, 400);
  }

  const parsed = tutorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError({ code: "invalid_request", message: "Invalid request body." }, 400);
  }

  const { messages, context, model, temperature, maxOutputTokens, stream } = parsed.data;

  try {
    const adapter = await createActiveAdapter();
    const client = new AIClient(adapter);
    const service = createTutorService(client);

    if (stream) {
      const encoder = new TextEncoder();
      const source = service.chatStream({ messages, context, model, temperature, maxOutputTokens });
      const readable = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            for await (const chunk of source) {
              controller.enqueue(encoder.encode(`${JSON.stringify(chunk)}\n`));
            }
          } catch (error) {
            controller.enqueue(
              encoder.encode(`${JSON.stringify({ error: errorPayload(error) })}\n`),
            );
          } finally {
            controller.close();
          }
        },
      });
      return new Response(readable, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const response = await service.chat({ messages, context, model, temperature, maxOutputTokens });
    return Response.json({ text: response.text, model: response.model, usage: response.usage });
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

function errorPayload(error: unknown): { code: string; message: string } {
  const aiError = toAIError(error);
  return { code: aiError.code, message: aiError.message };
}

function toAIError(error: unknown): AIError {
  if (isAIError(error)) return error;
  return new AIError({
    code: "unknown",
    message: "An unexpected error occurred while contacting the AI provider.",
    cause: error,
  });
}