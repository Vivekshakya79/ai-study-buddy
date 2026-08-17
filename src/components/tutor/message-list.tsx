"use client";

import type { TutorMessage } from "@/lib/ai/services/tutor";
import { Spinner } from "@/components/ui/spinner";
import { GraduationCapIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export interface MessageListProps {
  messages: TutorMessage[];
  isStreaming: boolean;
}

/**
 * Renders the tutor conversation. User messages right-aligned, tutor messages
 * left-aligned. Shows a "thinking" indicator while the first chunk is pending.
 */
export function MessageList({ messages, isStreaming }: MessageListProps) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <GraduationCapIcon className="h-6 w-6" />
        </div>
        <p className="max-w-sm text-sm text-muted-foreground">
          Ask a question and your tutor will explain it step by step, at your
          level.
        </p>
      </div>
    );
  }

  return (
    <ol aria-live="polite" className="space-y-4">
      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const isThinking =
          isLast && isStreaming && message.role === "assistant" && message.content === "";
        return (
          <li
            key={index}
            className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed",
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground",
              )}
            >
              {isThinking ? (
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <Spinner label="Your tutor is thinking" />
                  Thinking…
                </span>
              ) : (
                message.content
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}