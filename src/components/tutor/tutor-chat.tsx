"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TutorMessage } from "@/lib/ai/services/tutor";
import { MessageList } from "@/components/tutor/message-list";
import { MessageInput } from "@/components/tutor/message-input";
import { Button } from "@/components/ui/button";
import { AlertTriangleIcon } from "@/components/ui/icons";

type ChatStatus = "idle" | "streaming" | "error";

interface ChatError {
  code: string;
  message: string;
}

/** Client-side error carrying the normalized AI error code. */
class TutorRequestError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "TutorRequestError";
    this.code = code;
  }
}

/** Maps AI error codes to friendly, non-technical copy. */
function friendlyError(error: ChatError): { title: string; description: string } {
  switch (error.code) {
    case "not_configured":
      return {
        title: "The AI tutor isn't set up yet",
        description:
          "The AI provider needs an API key before the tutor can answer. Check the server configuration.",
      };
    case "auth_error":
      return {
        title: "AI provider authentication failed",
        description: "The configured API key was rejected. Check the server configuration.",
      };
    case "rate_limited":
    case "quota_exceeded":
      return {
        title: "The AI is busy right now",
        description: "Too many requests in a short time. Please wait a moment and try again.",
      };
    case "timeout":
      return {
        title: "The AI took too long",
        description: "The request timed out. Please try again.",
      };
    case "network":
      return {
        title: "Could not reach the AI",
        description: "There was a network problem. Please check your connection and try again.",
      };
    default:
      return {
        title: "Something went wrong",
        description: "The tutor could not complete your request. Please try again.",
      };
  }
}

/**
 * AI Tutor chat (client). Owns conversation state, streaming, cancellation,
 * and error/loading states. Talks ONLY to /api/ai/tutor — never to providers.
 */
export function TutorChat() {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<ChatError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isStreaming = status === "streaming";

  const sendMessage = useCallback(
    async (content: string, historyOverride?: TutorMessage[]) => {
      const trimmed = content.trim();
      if (!trimmed || status === "streaming") return;

      const history = historyOverride ?? [...messages, { role: "user", content: trimmed }];
      setMessages(history);
      setError(null);
      setStatus("streaming");

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/ai/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, stream: true }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { code?: string; message?: string };
          } | null;
          throw new TutorRequestError(
            body?.error?.code ?? "unknown",
            body?.error?.message ?? "The tutor could not be reached.",
          );
        }
        if (!response.body) {
          throw new TutorRequestError("unknown", "The tutor returned an empty response.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const chunk = JSON.parse(line) as {
              delta?: string;
              error?: { code?: string; message?: string };
            };
            if (chunk.error) {
              throw new TutorRequestError(
                chunk.error.code ?? "unknown",
                chunk.error.message ?? "The tutor stopped responding.",
              );
            }
            if (chunk.delta) {
              setMessages((prev) => {
                const copy = [...prev];
                const last = copy[copy.length - 1];
                copy[copy.length - 1] = {
                  role: "assistant",
                  content: (last?.content ?? "") + chunk.delta,
                };
                return copy;
              });
            }
          }
        }
        setStatus("idle");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setStatus("idle");
          return;
        }
        setError({
          code: err instanceof TutorRequestError ? err.code : "unknown",
          message: err instanceof Error ? err.message : "Something went wrong.",
        });
        setStatus("error");
      } finally {
        abortRef.current = null;
      }
    },
    [messages, status],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const retry = useCallback(() => {
    const lastUserIndex = [...messages].reverse().findIndex((message) => message.role === "user");
    if (lastUserIndex === -1) return;
    const lastUser = messages[messages.length - 1 - lastUserIndex];
    const history = messages.slice(0, messages.length - lastUserIndex);
    setError(null);
    void sendMessage(lastUser.content, history);
  }, [messages, sendMessage]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const friendly = error ? friendlyError(error) : null;

  return (
    <div className="flex h-[70vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
        <MessageList messages={messages} isStreaming={isStreaming} />
      </div>

      {friendly ? (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm"
        >
          <AlertTriangleIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div className="flex-1">
            <p className="font-medium text-destructive">{friendly.title}</p>
            <p className="text-muted-foreground">{friendly.description}</p>
          </div>
          <Button variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="border-t border-border p-4">
        <MessageInput
          disabled={isStreaming}
          streaming={isStreaming}
          onSend={(content) => void sendMessage(content)}
          onStop={stop}
        />
      </div>
    </div>
  );
}