import type { NextRequest } from "next/server";
import { jsonError, toPersistenceErrorResponse } from "@/lib/persistence/api";
import { getAnonymousOwner, getOrCreateAnonymousOwner } from "@/lib/persistence/session";
import { createChatSessionService } from "@/lib/persistence/service";
import { chatSessionCreateSchema } from "@/lib/persistence/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Chat sessions API (Milestone 9).
 *
 * POST creates a chat session (context + optional topic/messages) scoped to
 * the anonymous owner cookie; GET lists the current owner's sessions
 * (summaries only, newest first).
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = chatSessionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid chat session.", 400);
  }

  try {
    const ownerId = await getOrCreateAnonymousOwner();
    const service = createChatSessionService();
    const session = await service.create(ownerId, parsed.data);
    return Response.json({ session }, { status: 201 });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}

export async function GET() {
  try {
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return Response.json({ sessions: [] });
    }
    const service = createChatSessionService();
    const sessions = await service.list(ownerId);
    return Response.json({ sessions });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}