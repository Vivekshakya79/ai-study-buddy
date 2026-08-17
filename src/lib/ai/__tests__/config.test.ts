import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    AI_PROVIDER: "deepseek",
    AI_DEFAULT_MODEL: undefined,
    AI_MAX_RETRIES: 2,
    AI_TIMEOUT_MS: 60000,
    AI_TEMPERATURE: undefined,
    AI_MAX_OUTPUT_TOKENS: undefined,
    GEMINI_API_KEY: undefined,
    DEEPSEEK_API_KEY: "sk-test",
    OPENROUTER_API_KEY: undefined,
  },
}));

import {
  DEFAULT_MODELS,
  getActiveProvider,
  getDefaultModel,
  isProviderConfigured,
  resolveModelConfig,
} from "@/lib/ai/config";

describe("ai config", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the active provider from env", () => {
    expect(getActiveProvider()).toBe("deepseek");
  });

  it("falls back to per-provider default model", () => {
    expect(getDefaultModel("deepseek")).toBe("deepseek-chat");
    expect(getDefaultModel("gemini")).toBe(DEFAULT_MODELS.gemini);
  });

  it("resolves provider + model configuration", () => {
    expect(resolveModelConfig()).toEqual({ provider: "deepseek", model: "deepseek-chat" });
    expect(resolveModelConfig({ model: "deepseek-reasoner" })).toEqual({
      provider: "deepseek",
      model: "deepseek-reasoner",
    });
  });

  it("reports configured providers without exposing keys", () => {
    expect(isProviderConfigured("deepseek")).toBe(true);
    expect(isProviderConfigured("gemini")).toBe(false);
    expect(isProviderConfigured("mock")).toBe(true);
  });
});