/**
 * Bounded limits for the M9 persistence layer.
 *
 * These keep storage predictable and mirror the existing AI-side bounds
 * (TUTOR_CONTEXT_MAX_LENGTH, tutor message schema) so the persisted data can
 * never exceed what the AI services already accept.
 */

/** Maximum length of a saved title (materials and chat sessions). */
export const TITLE_MAX_LENGTH = 200;

/** Maximum length of an optional chat-session topic. */
export const TOPIC_MAX_LENGTH = 200;

/** Maximum length of pasted study material content. */
export const CONTENT_MAX_LENGTH = 20_000;

/** Maximum length of a chat session's context — mirrors TUTOR_CONTEXT_MAX_LENGTH. */
export const CHAT_CONTEXT_MAX_LENGTH = 8_000;

/**
 * Maximum number of messages persisted per chat session.
 *
 * This matches the tutor request schema's message cap (100) so a full
 * conversation survives a refresh for display/resume, while the AI service
 * still only sends the last TUTOR_MAX_HISTORY_MESSAGES (20) to the model.
 */
export const CHAT_MESSAGES_MAX = 100;

/** Maximum length of a single persisted message — mirrors the tutor schema. */
export const MESSAGE_CONTENT_MAX_LENGTH = 100_000;

/** Length (hex chars) of the server-generated anonymous owner id. */
export const OWNER_ID_LENGTH = 64;