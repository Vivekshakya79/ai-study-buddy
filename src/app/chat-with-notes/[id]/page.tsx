import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatWithNotesRunner } from "@/components/chat-with-notes/chat-with-notes-runner";
import { createChatSessionService } from "@/lib/persistence/service";
import { getAnonymousOwner } from "@/lib/persistence/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat with Notes",
  description: "Resume a saved chat with your study material.",
};

/**
 * Resume a saved chat session (Milestone 9).
 * Server shell: loads the session for the current anonymous owner and seeds
 * the ChatWithNotesRunner with its context, topic, and message history. A
 * missing owner or session renders the not-found page.
 */
export default async function ResumeChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ownerId = await getAnonymousOwner();
  if (!ownerId) notFound();

  let session;
  try {
    const service = createChatSessionService();
    session = await service.get(ownerId, id);
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Chat with Notes</h1>
        <p className="text-muted-foreground">{session.title}</p>
      </header>
      <ChatWithNotesRunner
        sessionId={session.id}
        initialMaterial={session.context}
        initialTopic={session.topic}
        initialMessages={session.messages}
      />
    </div>
  );
}