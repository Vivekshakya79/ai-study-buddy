import { env } from "@/lib/env";
import { AI_PROVIDER_IDS, type AIProviderId, type AIModelConfig } from "@/lib/ai/types";

/**
 * Provider + model selection is CONFIGURATION, not hard-coded domain logic.
 * The active provider and default model come from environment variables;
 * feature code never names a specific provider or model.
 */

/** Sensible default model per provider, used when AI_DEFAULT_MODEL is unset. */
export const DEFAULT_MODELS: Record<AIProviderId, string> = {
  gemini: "gemini-2.5-flash",
  deepseek: "deepseek-chat",
  openrouter: "openai/gpt-4o-mini",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-haiku-latest",
  local: "local-model",
  mock: "mock-model",
};

/** The provider selected via AI_PROVIDER (defaults to gemini). */
export function getActiveProvider(): AIProviderId {
  return env.AI_PROVIDER;
}

/** The default model for a provider (AI_DEFAULT_MODEL overrides the built-in default). */
export function getDefaultModel(provider: AIProviderId = getActiveProvider()): string {
  return env.AI_DEFAULT_MODEL ?? DEFAULT_MODELS[provider];
}

/** Resolves the effective provider + model for a request. */
export function resolveModelConfig(overrides?: {
  provider?: AIProviderId;
  model?: string;
}): AIModelConfig {
  const provider = overrides?.provider ?? getActiveProvider();
  return { provider, model: overrides?.model ?? getDefaultModel(provider) };
}

/** Whether a provider has everything it needs to run (key present; mock always). */
export function isProviderConfigured(provider: AIProviderId = getActiveProvider()): boolean {
  if (provider === "mock") return true;
  switch (provider) {
    case "gemini":
      return Boolean(env.GEMINI_API_KEY);
    case "deepseek":
      return Boolean(env.DEEPSEEK_API_KEY);
    case "openrouter":
      return Boolean(env.OPENROUTER_API_KEY);
    default:
      return false;
  }
}

/** Global AI client behavior (retries, timeout, sampling defaults). */
export const aiConfig = {
  maxRetries: env.AI_MAX_RETRIES,
  timeoutMs: env.AI_TIMEOUT_MS,
  temperature: env.AI_TEMPERATURE,
  maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
} as const;

// Re-exported for convenience so consumers can import from one place.
export { AI_PROVIDER_IDS };