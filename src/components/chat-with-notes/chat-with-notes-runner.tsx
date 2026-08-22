"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TutorMessage } from "@/lib/ai/services/tutor";
import { TUTOR_CONTEXT_MAX_LENGTH } from "@/lib/ai/services/tutor";
import { AIRequestError, friendlyAIError } from "@/lib/ai/ui-errors";
import { createChatSession, saveStudyMaterial, updateChatSession } from "@/lib/persistence/client";
import { MessageList } from "@/components/tutor/message-list";
import { MessageInput } from "@/components/tutor/message-input";
import { Button } from "@/components/ui/button";
import { AlertTriangleIcon, BookOpenIcon } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/spinner";

type ChatPhase = "setup" | "chat";
type ChatStatus = "idle" | "streaming" | "error";

interface ChatError {
  code: string;
  message: string;
}

export interface ChatWithNotesRunnerProps {
  /** Id of the persisted chat session this runner is resuming (if any). */
  sessionId?: string;
  /** Pre-filled study material (used when resuming a saved session). */
  initialMaterial?: string;
  /** Pre-filled topic (used when resuming a saved session). */
  initialTopic?: string;
  /** Pre-filled message history (used when resuming a saved session). */
  initialMessages?: TutorMessage[];
}

/**
 * Chat with Notes runner (client). Owns the two-phase state machine
 * (setup → chat), the study-material context, conversation state, streaming,
 * cancellation, and error/loading states.
 *
 * Talks ONLY to the existing /api/ai/tutor endpoint — never to providers. The
 * material is sent as `context` with EVERY request so the tutor stays grounded
 * in it for the whole conversation. Sessions are persisted to the Study
 * Library (Milestone 9): a session is created when a chat starts and messages
 * are saved after each answer, so a page refresh can resume the conversation.
 */
export function ChatWithNotesRunner({
  sessionId,
  initialMaterial = "",
  initialTopic = "",
  initialMessages = [],
}: ChatWithNotesRunnerProps) {
  const [phase, setPhase] = useState<ChatPhase>(
    initialMessages.length > 0 ? "chat" : "setup",
  );
  const [material, setMaterial] = useState(initialMaterial);
  const [topic, setTopic] = useState(initialTopic);
  const [messages, setMessages] = useState<TutorMessage[]>(initialMessages);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<ChatError | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(sessionId ?? null);
  const [saveError, setSaveError] = useState(false);
  const [materialSaveState, setMaterialSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [savedMaterialId, setSavedMaterialId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isStreaming = status === "streaming";
  const context = material.trim();

  const persistMessages = useCallback(
    async (finalMessages: TutorMessage[]) => {
      try {
        if (activeSessionId) {
          await updateChatSession(activeSessionId, { messages: finalMessages });
        } else {
          const session = await createChatSession({
            context,
            topic: topic.trim() || undefined,
            messages: finalMessages,
          });
          setActiveSessionId(session.id);
        }
        setSaveError(false);
      } catch {
        setSaveError(true);
      }
    },
    [activeSessionId, context, topic],
  );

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

      let assistantContent = "";

      try {
        const response = await fetch("/api/ai/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, context, stream: true }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { code?: string; message?: string };
          } | null;
          throw new AIRequestError(
            body?.error?.code ?? "unknown",
            body?.error?.message ?? "The tutor could not be reached.",
          );
        }
        if (!response.body) {
          throw new AIRequestError("unknown", "The tutor returned an empty response.");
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
              throw new AIRequestError(
                chunk.error.code ?? "unknown",
                chunk.error.message ?? "The tutor stopped responding.",
              );
            }
            if (chunk.delta) {
              assistantContent += chunk.delta;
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
        const finalMessages = [
          ...history,
          { role: "assistant" as const, content: assistantContent },
        ];
        void persistMessages(finalMessages);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setStatus("idle");
          return;
        }
        setError({
          code: err instanceof AIRequestError ? err.code : "unknown",
          message: err instanceof Error ? err.message : "Something went wrong.",
        });
        setStatus("error");
      } finally {
        abortRef.current = null;
      }
    },
    [messages, status, context, persistMessages],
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

  const handleStartChat = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!context || phase === "chat") return;
    setMessages([]);
    setError(null);
    setStatus("idle");
    setSaveError(false);
    setPhase("chat");
    try {
      if (activeSessionId) {
        await updateChatSession(activeSessionId, {
          context,
          topic: topic.trim() || undefined,
          messages: [],
        });
      } else {
        const session = await createChatSession({
          context,
          topic: topic.trim() || undefined,
          messages: [],
        });
        setActiveSessionId(session.id);
      }
    } catch {
      // Session creation failed — the chat still works and messages are saved
      // lazily on the first successful persist.
    }
  };

  const handleEditMaterial = () => {
    setPhase("setup");
  };

  const handleSaveMaterial = async () => {
    setMaterialSaveState("saving");
    try {
      const saved = await saveStudyMaterial({ type: "pasted_material", content: material });
      setSavedMaterialId(saved.id);
      setMaterialSaveState("saved");
    } catch {
      setMaterialSaveState("error");
    }
  };

  const handleStartOver = () => {
    setMaterial("");
    setTopic("");
    setMessages([]);
    setError(null);
    setStatus("idle");
    setPhase("setup");
    setActiveSessionId(null);
    setSaveError(false);
    setMaterialSaveState("idle");
    setSavedMaterialId(null);
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const friendly = error ? friendlyAIError(error.code) : null;

  if (phase === "chat") {
    return (
      <div className="flex h-[70vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-sm">
            <BookOpenIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-medium text-foreground">Chatting with your notes</span>
            {topic.trim() ? (
              <span className="text-muted-foreground">— {topic.trim()}</span>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleEditMaterial}>
              Edit material
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleStartOver}>
              Start over
            </Button>
          </div>
        </div>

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

        {saveError ? (
          <div
            role="alert"
            className="mx-4 mb-2 flex items-start gap-3 rounded-lg border border-border bg-muted p-3 text-sm"
          >
            <AlertTriangleIcon
              className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="font-medium text-foreground">
                Your answer is ready, but we couldn&apos;t save the session.
              </p>
              <p className="text-muted-foreground">You can retry saving, or keep chatting.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => void persistMessages(messages)}>
              Retry save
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

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <BookOpenIcon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
        Chat with your notes
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Paste what you&apos;re studying, then ask your tutor questions about it.
      </p>

      <form onSubmit={(event) => void handleStartChat(event)} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="cwn-material"
            className="block text-sm font-medium text-foreground"
          >
            Study material
          </label>
          <textarea
            id="cwn-material"
            value={material}
            onChange={(event) => setMaterial(event.target.value)}
            placeholder="Paste your class notes, a chapter, or a passage you're studying…"
            maxLength={TUTOR_CONTEXT_MAX_LENGTH}
            required
            rows={6}
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <p className="text-right text-xs text-muted-foreground">
            {material.length.toLocaleString()} / {TUTOR_CONTEXT_MAX_LENGTH.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">
            This material is sent with every message so your tutor can answer
            from it.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="cwn-topic"
            className="block text-sm font-medium text-foreground"
          >
            Topic <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="cwn-topic"
            type="text"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="e.g. Photosynthesis, The French Revolution…"
            maxLength={200}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {materialSaveState === "saved" && savedMaterialId ? (
            <span className="text-sm font-medium text-success">Saved to your library</span>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSaveMaterial()}
              disabled={!context || materialSaveState === "saving"}
            >
              {materialSaveState === "saving" ? <Spinner label="Saving" /> : null}
              {materialSaveState === "saving" ? "Saving…" : "Save material"}
            </Button>
          )}
          <Button type="submit" disabled={!context}>
            Start chat
          </Button>
        </div>
        {materialSaveState === "error" ? (
          <p role="alert" className="mt-3 text-right text-sm text-destructive">
            Couldn&apos;t save. Please try again.
          </p>
        ) : null}
      </form>
    </div>
  );
}