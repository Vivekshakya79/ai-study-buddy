import type { Metadata } from "next";
import { LibraryRunner } from "@/components/library/library-runner";
import { createChatSessionService, createStudyMaterialService } from "@/lib/persistence/service";
import { getAnonymousOwner } from "@/lib/persistence/session";
import type { ChatSessionSummaryDTO, StudyMaterialSummaryDTO } from "@/lib/persistence/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Study Library",
  description: "Your saved study materials and chat sessions, stored privately in this browser.",
};

/**
 * Study Library page (Milestone 9).
 * Server shell: reads the anonymous owner cookie and loads the current
 * owner's saved materials and chat sessions, then hands them to the client
 * LibraryRunner for rendering and deletion.
 */
export default async function LibraryPage() {
  const ownerId = await getAnonymousOwner();

  let materials: StudyMaterialSummaryDTO[] = [];
  let sessions: ChatSessionSummaryDTO[] = [];
  if (ownerId) {
    const materialService = createStudyMaterialService();
    const chatService = createChatSessionService();
    [materials, sessions] = await Promise.all([
      materialService.list(ownerId),
      chatService.list(ownerId),
    ]);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Study Library</h1>
        <p className="text-muted-foreground">
          Your saved study materials and chat sessions, stored privately in this browser.
        </p>
      </header>
      <LibraryRunner initialMaterials={materials} initialSessions={sessions} />
    </div>
  );
}