/**
 * Persistence-specific error taxonomy (Milestone 9).
 *
 * Deliberately SEPARATE from the AI error system (`@/lib/ai/errors`). AI
 * failures and persistence failures are different concerns and must never be
 * conflated. These errors are safe to surface to the UI (friendly copy lives
 * in `ui-errors.ts`); they never carry SQL, stack traces, or internals.
 */

export type PersistenceErrorCode = "not_found" | "invalid_request" | "storage_error";

export class PersistenceError extends Error {
  readonly code: PersistenceErrorCode;

  constructor(code: PersistenceErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "PersistenceError";
    this.code = code;
  }
}

export function isPersistenceError(error: unknown): error is PersistenceError {
  return error instanceof PersistenceError;
}

/** Maps a persistence error code to its HTTP status. */
export function httpStatusForPersistenceCode(code: PersistenceErrorCode): number {
  switch (code) {
    case "not_found":
      return 404;
    case "invalid_request":
      return 400;
    case "storage_error":
      return 500;
  }
}