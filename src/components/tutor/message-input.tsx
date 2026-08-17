"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRightIcon, CloseIcon } from "@/components/ui/icons";

export interface MessageInputProps {
  disabled?: boolean;
  streaming?: boolean;
  onSend: (content: string) => void;
  onStop: () => void;
}

/**
 * Tutor message input. Enter sends, Shift+Enter inserts a newline. While the
 * tutor is streaming, the send button becomes a Stop button.
 */
export function MessageInput({ disabled, streaming, onSend, onStop }: MessageInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    textareaRef.current?.focus();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex items-end gap-2"
    >
      <label htmlFor="tutor-input" className="sr-only">
        Ask your tutor
      </label>
      <textarea
        id="tutor-input"
        ref={textareaRef}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="Ask anything you're learning…"
        rows={1}
        disabled={disabled}
        className="min-h-[44px] flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
      />
      {streaming ? (
        <Button type="button" variant="outline" onClick={onStop} aria-label="Stop generating">
          <CloseIcon className="h-4 w-4" />
          Stop
        </Button>
      ) : (
        <Button type="submit" disabled={disabled} aria-label="Send message">
          <ArrowRightIcon className="h-4 w-4" />
          Send
        </Button>
      )}
    </form>
  );
}