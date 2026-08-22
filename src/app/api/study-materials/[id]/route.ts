import type { NextRequest } from "next/server";
import { jsonError, toPersistenceErrorResponse } from "@/lib/persistence/api";
import { getAnonymousOwner } from "@/lib/persistence/session";
import { createStudyMaterialService } from "@/lib/persistence/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Single study material API (Milestone 9).
 *
 * GET returns one saved material; DELETE removes it. Both are scoped to the
 * anonymous owner cookie — a request without a valid owner (or for another
 * owner's material) is treated as not found.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return jsonError("Study material not found.", 404, "not_found");
    }
    const service = createStudyMaterialService();
    const material = await service.get(ownerId, id);
    return Response.json({ material });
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
      return jsonError("Study material not found.", 404, "not_found");
    }
    const service = createStudyMaterialService();
    await service.remove(ownerId, id);
    return Response.json({ ok: true });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}