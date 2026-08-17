import type { AIProviderId } from "@/lib/ai/types";

/**
 * Structured AI error codes. Every provider error is normalized to one of
 * these so feature code never has to understand provider-specific errors.
 */
export type AIErrorCode =
  | "not_configured"
  | "invalid_request"
  | "auth_error"
  | "rate_limited"
  | "quota_exceeded"
  | "timeout"
  | "network"
  | "provider_error"
  | "validation_error"
  | "unknown";

export interface AIErrorOptions {
  provider?: AIProviderId;
  code: AIErrorCode;
  message: string;
  status?: number;
  retryable?: boolean;
  retryAfterMs?: number;
  cause?: unknown;
}

/** Codes that are safe to retry automatically. */
export const RETRYABLE_CODES: ReadonlySet<AIErrorCode> = new Set([
  "rate_limited",
  "quota_exceeded",
  "timeout",
  "network",
  "provider_error",
]);

export class AIError extends Error {
  readonly provider?: AIProviderId;
  readonly code: AIErrorCode;
  readonly status?: number;
  readonly retryable: boolean;
  readonly retryAfterMs?: number;

  constructor(options: AIErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = "AIError";
    this.provider = options.provider;
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable ?? RETRYABLE_CODES.has(options.code);
    this.retryAfterMs = options.retryAfterMs;
  }
}

export function isAIError(error: unknown): error is AIError {
  return error instanceof AIError;
}

export function isRetryableError(error: unknown): boolean {
  return isAIError(error) && error.retryable;
}

/** Maps an HTTP status code to the closest AI error code. */
export function codeFromHttpStatus(status: number): AIErrorCode {
  if (status === 401 || status === 403) return "auth_error";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "provider_error";
  if (status === 400 || status === 422) return "invalid_request";
  return "unknown";
}

/** Maps an AI error code to the HTTP status used in API responses. */
export function httpStatusForErrorCode(code: AIErrorCode): number {
  switch (code) {
    case "invalid_request":
      return 400;
    case "auth_error":
      return 401;
    case "rate_limited":
    case "quota_exceeded":
      return 429;
    case "validation_error":
      return 422;
    case "not_configured":
      return 503;
    case "timeout":
      return 504;
    case "network":
    case "provider_error":
      return 502;
    default:
      return 500;
  }
}