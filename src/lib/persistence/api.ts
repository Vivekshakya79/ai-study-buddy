import { NextResponse } from "next/server";
import { httpStatusForPersistenceCode, isPersistenceError } from "./errors";

/**
 * Shared helpers for persistence API routes (Milestone 9).
 *
 * SERVER-SIDE ONLY — never import this module from a Client Component.
 */

/** Returns a JSON error response with a stable `{ error: { code, message } }` shape. */
export function jsonError(
  message: string,
  status: number,
  code = "invalid_request",
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * Converts any thrown error into a safe JSON error response. Persistence
 * errors map to their HTTP status; storage errors never leak internals; any
 * unexpected error becomes a generic 500.
 */
export function toPersistenceErrorResponse(error: unknown): NextResponse {
  if (isPersistenceError(error)) {
    const status = httpStatusForPersistenceCode(error.code);
    const message =
      error.code === "storage_error"
        ? "Something went wrong while saving your data."
        : error.message;
    return NextResponse.json({ error: { code: error.code, message } }, { status });
  }
  console.error("Unexpected persistence error:", error);
  return NextResponse.json(
    { error: { code: "storage_error", message: "Something went wrong." } },
    { status: 500 },
  );
}