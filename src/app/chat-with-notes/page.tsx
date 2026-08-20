import type { Metadata } from "next";
import { ChatWithNotesRunner } from "@/components/chat-with-notes/chat-with-notes-runner";

export const metadata: Metadata = {
  title: "Chat with Notes",
  description:
    "Paste your study material and ask your AI tutor questions about it.",
};

/**
 * Chat with Notes page (Milestone 8).
 * Server shell: metadata + layout. All interactivity lives in the client
 * ChatWithNotesRunner component.
 */
export default function ChatWithNotesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Chat with Notes
        </h1>
        <p className="text-muted-foreground">
          Paste your study material, then ask your tutor questions about it.
        </p>
      </header>
      <ChatWithNotesRunner />
    </div>
  );
}