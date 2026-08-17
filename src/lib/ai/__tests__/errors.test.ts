import { describe, expect, it } from "vitest";
import {
  AIError,
  codeFromHttpStatus,
  httpStatusForErrorCode,
  isAIError,
  isRetryableError,
} from "@/lib/ai/errors";

describe("AIError", () => {
  it("marks retryable codes as retryable by default", () => {
    expect(new AIError({ code: "rate_limited", message: "x" }).retryable).toBe(true);
    expect(new AIError({ code: "timeout", message: "x" }).retryable).toBe(true);
    expect(new AIError({ code: "network", message: "x" }).retryable).toBe(true);
    expect(new AIError({ code: "auth_error", message: "x" }).retryable).toBe(false);
    expect(new AIError({ code: "invalid_request", message: "x" }).retryable).toBe(false);
    expect(new AIError({ code: "not_configured", message: "x" }).retryable).toBe(false);
  });

  it("allows overriding retryable", () => {
    const error = new AIError({ code: "rate_limited", message: "x", retryable: false });
    expect(error.retryable).toBe(false);
  });

  it("preserves provider, status, and retryAfterMs", () => {
    const error = new AIError({
      provider: "deepseek",
      code: "rate_limited",
      message: "busy",
      status: 429,
      retryAfterMs: 5000,
    });
    expect(error.provider).toBe("deepseek");
    expect(error.status).toBe(429);
    expect(error.retryAfterMs).toBe(5000);
  });

  it("isAIError and isRetryableError work", () => {
    const error = new AIError({ code: "network", message: "x" });
    expect(isAIError(error)).toBe(true);
    expect(isRetryableError(error)).toBe(true);
    expect(isRetryableError(new Error("plain"))).toBe(false);
    expect(isRetryableError(null)).toBe(false);
  });
});

describe("codeFromHttpStatus", () => {
  it("maps statuses to error codes", () => {
    expect(codeFromHttpStatus(401)).toBe("auth_error");
    expect(codeFromHttpStatus(403)).toBe("auth_error");
    expect(codeFromHttpStatus(429)).toBe("rate_limited");
    expect(codeFromHttpStatus(500)).toBe("provider_error");
    expect(codeFromHttpStatus(400)).toBe("invalid_request");
    expect(codeFromHttpStatus(422)).toBe("invalid_request");
    expect(codeFromHttpStatus(418)).toBe("unknown");
  });
});

describe("httpStatusForErrorCode", () => {
  it("maps error codes to HTTP statuses", () => {
    expect(httpStatusForErrorCode("invalid_request")).toBe(400);
    expect(httpStatusForErrorCode("auth_error")).toBe(401);
    expect(httpStatusForErrorCode("rate_limited")).toBe(429);
    expect(httpStatusForErrorCode("quota_exceeded")).toBe(429);
    expect(httpStatusForErrorCode("validation_error")).toBe(422);
    expect(httpStatusForErrorCode("not_configured")).toBe(503);
    expect(httpStatusForErrorCode("timeout")).toBe(504);
    expect(httpStatusForErrorCode("network")).toBe(502);
    expect(httpStatusForErrorCode("provider_error")).toBe(502);
    expect(httpStatusForErrorCode("unknown")).toBe(500);
  });
});