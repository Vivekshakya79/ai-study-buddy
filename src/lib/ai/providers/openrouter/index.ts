import { OpenAICompatibleAdapter } from "@/lib/ai/providers/http/openai-compatible";
import type { AIProviderAdapter } from "@/lib/ai/types";
import { AIError } from "@/lib/ai/errors";
import { env } from "@/lib/env";

/**
 * OpenRouter provider adapter.
 *
 * OpenRouter exposes an OpenAI-compatible HTTP API, so it reuses the shared
 * OpenAI-compatible adapter. It has NO dependency on Google's SDK — each
 * provider is fully isolated in its own folder.
 */

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const OPENROUTER_DEFAULT_MODEL = "openai/gpt-4o-mini";

export function createOpenRouterAdapter(): AIProviderAdapter {
  if (!env.OPENROUTER_API_KEY) {
    throw new AIError({
      provider: "openrouter",
      code: "not_configured",
      message: "OpenRouter is not configured. Set OPENROUTER_API_KEY in your environment.",
    });
  }
  return new OpenAICompatibleAdapter({
    id: "openrouter",
    baseUrl: OPENROUTER_BASE_URL,
    apiKey: env.OPENROUTER_API_KEY,
    defaultModel: OPENROUTER_DEFAULT_MODEL,
  });
}