import type { AIProviderAdapter, AIProviderId } from "@/lib/ai/types";
import { getActiveProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";

/**
 * Provider registry.
 *
 * Adapters are loaded lazily via dynamic import so only the active provider's
 * SDK is ever pulled into the server bundle. Unimplemented providers fail
 * fast with a clear `not_configured` error.
 */

type AdapterFactory = () => Promise<AIProviderAdapter>;

const factories: Record<AIProviderId, AdapterFactory> = {
  gemini: async () => (await import("@/lib/ai/providers/gemini")).createGeminiAdapter(),
  deepseek: async () => (await import("@/lib/ai/providers/deepseek")).createDeepSeekAdapter(),
  openrouter: async () => (await import("@/lib/ai/providers/openrouter")).createOpenRouterAdapter(),
  mock: async () => (await import("@/lib/ai/providers/mock")).createMockAdapter(),
  openai: () => notImplemented("openai"),
  anthropic: () => notImplemented("anthropic"),
  local: () => notImplemented("local"),
};

function notImplemented(provider: AIProviderId): Promise<AIProviderAdapter> {
  return Promise.reject(
    new AIError({
      provider,
      code: "not_configured",
      message: `The "${provider}" provider adapter is not implemented yet.`,
    }),
  );
}

export async function createAdapter(provider: AIProviderId): Promise<AIProviderAdapter> {
  return factories[provider]();
}

export async function createActiveAdapter(): Promise<AIProviderAdapter> {
  return createAdapter(getActiveProvider());
}