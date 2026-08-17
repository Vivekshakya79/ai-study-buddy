import type { AIProviderId, AIUsage } from "@/lib/ai/types";
import type { AIErrorCode } from "@/lib/ai/errors";

/**
 * Structured, privacy-safe AI event logging.
 *
 * NEVER logs prompts, responses, or API keys — only metadata needed for
 * observability (provider, model, status, duration, error code, usage).
 */

export interface AIEventLog {
  provider: AIProviderId;
  model?: string;
  status: "success" | "error";
  durationMs?: number;
  errorCode?: AIErrorCode;
  usage?: AIUsage;
}

export function logAIEvent(event: AIEventLog): void {
  const base = {
    event: "ai.request",
    provider: event.provider,
    model: event.model,
    status: event.status,
    durationMs: event.durationMs,
    errorCode: event.errorCode,
    usage: event.usage,
  };

  if (event.status === "error") {
    console.error("[ai]", base);
  } else {
    console.info("[ai]", base);
  }
}