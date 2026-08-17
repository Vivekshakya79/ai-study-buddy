import { OpenAICompatibleAdapter } from "@/lib/ai/providers/http/openai-compatible";
import type { AIProviderAdapter } from "@/lib/ai/types";
import { AIError } from "@/lib/ai/errors";
import { env } from "@/lib/env";

/**
 * DeepSeek provider adapter.
 *
 * DeepSeek exposes an OpenAI-compatible HTTP API, so it reuses the shared
 * OpenAI-compatible adapter. It has NO dependency on Google's SDK — each
 * provider is fully isolated in its own folder.
 */

const DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const DEEPSEEK_DEFAULT_MODEL = "deepseek-chat";

export function createDeepSeekAdapter(): AIProviderAdapter {
  if (!env.DEEPSEEK_API_KEY) {
    throw new AIError({
      provider: "deepseek",
      code: "not_configured",
      message: "DeepSeek is not configured. Set DEEPSEEK_API_KEY in your environment.",
    });
  }
  return new OpenAICompatibleAdapter({
    id: "deepseek",
    baseUrl: DEEPSEEK_BASE_URL,
    apiKey: env.DEEPSEEK_API_KEY,
    defaultModel: DEEPSEEK_DEFAULT_MODEL,
  });
}