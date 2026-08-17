import { z } from "zod";
import { AI_PROVIDER_IDS } from "@/lib/ai/types";

/**
 * Runtime environment validation.
 *
 * SERVER-SIDE ONLY — do not import this module from a Client Component.
 * It fails fast with a descriptive error when required environment variables
 * are missing or malformed, instead of letting the app misbehave silently.
 *
 * AI provider keys are optional (the app runs without them) and are read
 * only in server code — never in client components or NEXT_PUBLIC_ vars.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /**
   * Public origin of the app (e.g. https://studyverse.app).
   * Used for canonical/OG URLs. Falls back to the local dev origin when unset.
   */
  NEXT_PUBLIC_APP_URL: z.url().optional(),

  // --- AI provider configuration (server-only) ---

  /** Active provider used by the AI client. */
  AI_PROVIDER: z.enum(AI_PROVIDER_IDS).default("gemini"),

  /** Provider API keys (server-only; never NEXT_PUBLIC_). */
  GEMINI_API_KEY: z.string().min(1).optional(),
  DEEPSEEK_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),

  /** Default model used when a request omits `model`. */
  AI_DEFAULT_MODEL: z.string().min(1).optional(),

  /** AI client behavior. */
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(10).default(2),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(300_000).default(60_000),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).optional(),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(1).max(100_000).optional(),
});

function parseEnv(env: NodeJS.ProcessEnv) {
  const parsed = envSchema.safeParse(env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");

    throw new Error(`[env] Invalid or missing environment variables:\n${details}`);
  }

  return parsed.data;
}

export const env = parseEnv(process.env);
