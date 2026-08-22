import type { Metadata } from "next";
import { ChatWithNotesRunner } from "@/components/chat-with-notes/chat-with-notes-runner";
import { TUTOR_CONTEXT_MAX_LENGTH } from "@/lib/ai/services/tutor";
import { createStudyMaterialService } from "@/lib/persistence/service";
import { materialToChatText } from "@/lib/persistence/serialize";
import { getAnonymousOwner } from "@/lib/persistence/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat with Notes",
  description:
    "Paste your study material and ask your AI tutor questions about it.",
};

/**
 * Chat with Notes page (Milestone 8 + 9).
 * Server shell: metadata + layout. All interactivity lives in the client
 * ChatWithNotesRunner component.
 *
 * When opened with `?materialId=<id>` (from the Study Library or "Chat with
 * this"), the saved study material is loaded and pre-filled as the chat
 * context so the student can immediately start asking questions.
 */
export default async function ChatWithNotesPage({
  searchParams,
}: {
  searchParams: Promise<{ materialId?: string }>;
}) {
  const { materialId } = await searchParams;

  let initialMaterial = "";
  if (materialId) {
    const ownerId = await getAnonymousOwner();
    if (ownerId) {
      try {
        const service = createStudyMaterialService();
        const material = await service.get(ownerId, materialId);
        initialMaterial = materialToChatText(material.type, material.content).slice(
          0,
          TUTOR_CONTEXT_MAX_LENGTH,
        );
      } catch {
        // Unknown or inaccessible material — start with an empty setup.
        initialMaterial = "";
      }
    }
  }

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
      <ChatWithNotesRunner initialMaterial={initialMaterial} />
    </div>
  );
}