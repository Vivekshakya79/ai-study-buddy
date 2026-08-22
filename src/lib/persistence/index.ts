/**
 * Persistence barrel (Milestone 9).
 *
 * SERVER-SIDE ONLY — this module imports `node:sqlite` and `next/headers`.
 * Client Components must import from `./client` and `./types` instead.
 */

export * from "./errors";
export * from "./types";
export { getDatabase, createInMemoryDatabase } from "./db";
export {
  ANONYMOUS_OWNER_COOKIE,
  OWNER_COOKIE_MAX_AGE,
  getAnonymousOwner,
  getOrCreateAnonymousOwner,
  isValidOwnerId,
} from "./session";
export { createStudyMaterialService, createChatSessionService } from "./service";
export { materialToChatText } from "./serialize";
export {
  studyMaterialCreateSchema,
  studyMaterialTypeSchema,
  chatSessionCreateSchema,
  chatSessionUpdateSchema,
  deriveStudyMaterialTitle,
  deriveChatSessionTitle,
} from "./validation";
export type {
  StudyMaterialCreateInput,
  ChatSessionCreateInput,
  ChatSessionUpdateInput,
} from "./validation";