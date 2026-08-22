import type { NextRequest } from "next/server";
import { jsonError, toPersistenceErrorResponse } from "@/lib/persistence/api";
import { getAnonymousOwner, getOrCreateAnonymousOwner } from "@/lib/persistence/session";
import { createStudyMaterialService } from "@/lib/persistence/service";
import { studyMaterialCreateSchema } from "@/lib/persistence/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Study materials API (Milestone 9).
 *
 * POST creates a saved study material (notes / flashcards / explanation /
 * pasted text) scoped to the anonymous owner cookie; GET lists the current
 * owner's materials (summaries only, newest first).
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = studyMaterialCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid study material.", 400);
  }

  try {
    const ownerId = await getOrCreateAnonymousOwner();
    const service = createStudyMaterialService();
    const material = await service.create(ownerId, parsed.data);
    return Response.json({ material }, { status: 201 });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}

export async function GET() {
  try {
    const ownerId = await getAnonymousOwner();
    if (!ownerId) {
      return Response.json({ materials: [] });
    }
    const service = createStudyMaterialService();
    const materials = await service.list(ownerId);
    return Response.json({ materials });
  } catch (error) {
    return toPersistenceErrorResponse(error);
  }
}