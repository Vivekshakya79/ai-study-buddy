/**
 * Client-safe persistence errors (Milestone 9).
 *
 * Mirrors the server-side `PersistenceError` taxonomy so Client Components can
 * catch request failures and show friendly, non-technical copy. This module
 * contains no server imports and is safe for the client bundle.
 */

export type PersistenceRequestErrorCode = "not_found" | "invalid_request" | "storage_error";

export class PersistenceRequestError extends Error {
  readonly code: PersistenceRequestErrorCode;

  constructor(code: PersistenceRequestErrorCode, message: string) {
    super(message);
    this.name = "PersistenceRequestError";
    this.code = code;
  }
}

/** Friendly, student-facing copy for each persistence error code. */
export function friendlyPersistenceError(code: PersistenceRequestErrorCode): string {
  switch (code) {
    case "not_found":
      return "That study session could not be found.";
    case "invalid_request":
      return "That request couldn't be processed. Please try again.";
    case "storage_error":
      return "We couldn't save this right now. Please try again.";
  }
}