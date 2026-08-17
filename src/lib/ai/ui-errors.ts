/**
 * Client-safe helpers for surfacing AI errors in the UI.
 *
 * Pure functions with no server imports — safe to use from Client Components.
 * This is UI copy only; the AI error system itself lives in `@/lib/ai/errors`
 * and is reused as-is.
 */

/** Client-side error carrying the normalized AI error code. */
export class AIRequestError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AIRequestError";
    this.code = code;
  }
}

export interface FriendlyAIError {
  title: string;
  description: string;
}

/** Maps AI error codes to friendly, non-technical copy. */
export function friendlyAIError(code: string): FriendlyAIError {
  switch (code) {
    case "not_configured":
      return {
        title: "The AI isn't set up yet",
        description:
          "The AI provider needs an API key before this feature can work. Check the server configuration.",
      };
    case "auth_error":
      return {
        title: "AI provider authentication failed",
        description: "The configured API key was rejected. Check the server configuration.",
      };
    case "rate_limited":
    case "quota_exceeded":
      return {
        title: "The AI is busy right now",
        description: "Too many requests in a short time. Please wait a moment and try again.",
      };
    case "timeout":
      return {
        title: "The AI took too long",
        description: "The request timed out. Please try again.",
      };
    case "network":
      return {
        title: "Could not reach the AI",
        description: "There was a network problem. Please check your connection and try again.",
      };
    case "validation_error":
      return {
        title: "The AI returned an invalid response",
        description: "The response did not match the expected format. Please try again.",
      };
    default:
      return {
        title: "Something went wrong",
        description: "This feature could not complete your request. Please try again.",
      };
  }
}