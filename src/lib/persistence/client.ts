import {
  PersistenceRequestError,
  friendlyPersistenceError,
  type PersistenceRequestErrorCode,
} from "./ui-errors";
import type { ChatSessionDTO, StudyMaterialDTO, StudyMaterialType } from "./types";

/**
 * Client-safe fetch helpers for the persistence APIs (Milestone 9).
 *
 * CLIENT-SAFE — only `import type` from server modules, so nothing server-side
 * leaks into the client bundle. All helpers throw `PersistenceRequestError`
 * with a friendly message on failure.
 */

interface ErrorBody {
  error?: { code?: string; message?: string };
}

async function parseResponse<T>(response: Response): Promise<T> {
  let body: ErrorBody | null = null;
  try {
    body = (await response.json()) as ErrorBody;
  } catch {
    // Non-JSON error body — fall through to the generic message below.
  }
  if (!response.ok) {
    const rawCode = body?.error?.code;
    const code: PersistenceRequestErrorCode =
      rawCode === "not_found" || rawCode === "invalid_request" || rawCode === "storage_error"
        ? rawCode
        : "storage_error";
    const message = body?.error?.message ?? friendlyPersistenceError(code);
    throw new PersistenceRequestError(code, message);
  }
  return body as T;
}

/** Saves a study material (notes, flashcards, explanation, or pasted text). */
export async function saveStudyMaterial(input: {
  type: StudyMaterialType;
  title?: string;
  content: unknown;
}): Promise<StudyMaterialDTO> {
  const response = await fetch("/api/study-materials", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseResponse<{ material: StudyMaterialDTO }>(response);
  return data.material;
}

/** Deletes a saved study material. */
export async function deleteStudyMaterial(id: string): Promise<void> {
  const response = await fetch(`/api/study-materials/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await parseResponse<{ ok: true }>(response);
}

/** Creates a chat session (used when a student starts a new chat). */
export async function createChatSession(input: {
  title?: string;
  context: string;
  topic?: string;
  messages?: ChatSessionDTO["messages"];
}): Promise<ChatSessionDTO> {
  const response = await fetch("/api/chat-sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseResponse<{ session: ChatSessionDTO }>(response);
  return data.session;
}

/** Updates an existing chat session (used to persist new messages). */
export async function updateChatSession(
  id: string,
  input: {
    title?: string;
    context?: string;
    topic?: string;
    messages?: ChatSessionDTO["messages"];
  },
): Promise<ChatSessionDTO> {
  const response = await fetch(`/api/chat-sessions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseResponse<{ session: ChatSessionDTO }>(response);
  return data.session;
}

/** Deletes a chat session. */
export async function deleteChatSession(id: string): Promise<void> {
  const response = await fetch(`/api/chat-sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await parseResponse<{ ok: true }>(response);
}