import { env } from "@/lib/env";

/**
 * Central site configuration, consumed by metadata, the layout shell, and
 * marketing pages.
 *
 * NOTE: server-side only (imports `env`). Client components should receive
 * individual values as props instead of importing this module.
 */
export const siteConfig = {
  name: "AI Study Buddy",
  description:
    "Your AI-powered study companion — a smarter way to learn, understand, and stay on track.",
  url: env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  githubUrl: "https://github.com/Vivekshakya79/ai-study-buddy",
} as const;

export type SiteConfig = typeof siteConfig;
