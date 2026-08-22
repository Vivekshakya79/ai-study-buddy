import type { NextRequest } from "next/server";
import { jsonError, toPersistenceErrorResponse } from "@/lib/persistence/api";
import { getAnonymousOwner } from "@/lib/persistence/session";
import { createChatSessionService } from "@/lib/persistence/service";
import { chatSessionUpdateSchema } from "@/lib/persistence/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Single chat session API (Milestone 9).
 *
 * GET returns one session (with messages, for resume); PATCH updates any
 * subset of title/context/topic/messages; DELETE removes it. All operations
 * are scoped to the anonymous owner cookie.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return jsonError("Chat session not found.", 404, "not_found");
    }
    const service = createChatSessionService();
    const session = await service.get(ownerId, id);
    return Response.json({ session });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = chatSessionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid chat session update.", 400);
  }

  try {
    const { id } = await context.params;
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return jsonError("Chat session not found.", 404, "not_found");
    }
    const service = createChatSessionService();
    const session = await service.update(ownerId, id, parsed.data);
    return Response.json({ session });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return jsonError("Chat session not found.", 404, "not_found");
    }
    const service = createChatSessionService();
    await service.remove(ownerId, id);
    return Response.json({ ok: true });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}