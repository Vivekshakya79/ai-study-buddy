import { z } from "zod";

/**
 * Runtime environment validation.
 *
 * SERVER-SIDE ONLY — do not import this module from a Client Component.
 * It fails fast with a descriptive error when required environment variables
 * are missing or malformed, instead of letting the app misbehave silently.
 *
 * No API keys are read here in Milestone 1 (no AI integration yet).
 * When AI providers are added, their (server-only) keys will be validated
 * in this same schema.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /**
   * Public origin of the app (e.g. https://studyverse.app).
   * Used for canonical/OG URLs. Falls back to the local dev origin when unset.
   */
  NEXT_PUBLIC_APP_URL: z.url().optional(),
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
