"use client";

import { useState } from "react";
import Link from "next/link";
import { deleteChatSession, deleteStudyMaterial } from "@/lib/persistence/client";
import type {
  ChatSessionSummaryDTO,
  StudyMaterialSummaryDTO,
  StudyMaterialType,
} from "@/lib/persistence/types";
import {
  PersistenceRequestError,
  friendlyPersistenceError,
  type PersistenceRequestErrorCode,
} from "@/lib/persistence/ui-errors";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  MessageCircleIcon,
  TrashIcon,
} from "@/components/ui/icons";

const MATERIAL_TYPE_LABELS: Record<StudyMaterialType, string> = {
  notes: "Notes",
  flashcards: "Flashcards",
  explanation: "Explanation",
  pasted_material: "Pasted material",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export interface LibraryRunnerProps {
  initialMaterials: StudyMaterialSummaryDTO[];
  initialSessions: ChatSessionSummaryDTO[];
}

/**
 * Study Library runner (client). Renders the current owner's saved study
 * materials and chat sessions, with "Open" links into Chat with Notes and
 * two-step delete confirmation. Deletions call the persistence APIs and
 * update local state optimistically on success.
 */
export function LibraryRunner({ initialMaterials, initialSessions }: LibraryRunnerProps) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [sessions, setSessions] = useState(initialSessions);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEmpty = materials.length === 0 && sessions.length === 0;

  const errorCode = (err: unknown): PersistenceRequestErrorCode =>
    err instanceof PersistenceRequestError ? err.code : "storage_error";

  const handleDeleteMaterial = async (id: string) => {
    setDeleting(true);
    setError(null);
    try {
      await deleteStudyMaterial(id);
      setMaterials((prev) => prev.filter((material) => material.id !== id));
      setConfirmingId(null);
    } catch (err) {
      setError(friendlyPersistenceError(errorCode(err)));
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    setDeleting(true);
    setError(null);
    try {
      await deleteChatSession(id);
      setSessions((prev) => prev.filter((session) => session.id !== id));
      setConfirmingId(null);
    } catch (err) {
      setError(friendlyPersistenceError(errorCode(err)));
    } finally {
      setDeleting(false);
    }
  };

  if (isEmpty) {
    return (
      <EmptyState
        icon={<BookOpenIcon className="h-7 w-7" />}
        title="Your library is empty"
        description="Save notes, flashcards, or explanations from the study tools, or start a chat with your notes — they'll show up here."
        action={
          <Link href="/chat-with-notes" className={buttonVariants({ size: "md" })}>
            Chat with your notes
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-10">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm"
        >
          <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <p className="text-destructive">{error}</p>
        </div>
      ) : null}

      <section aria-labelledby="library-materials-heading">
        <div className="mb-4 flex items-center gap-2">
          <BookOpenIcon className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="library-materials-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Study materials
          </h2>
          <span className="text-sm text-muted-foreground">({materials.length})</span>
        </div>
        {materials.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            No saved materials yet. Save notes, flashcards, or an explanation from the study tools.
          </p>
        ) : (
          <ul className="space-y-3">
            {materials.map((material) => (
              <li
                key={material.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-foreground">{material.title}</span>
                    <Badge variant="secondary">{MATERIAL_TYPE_LABELS[material.type]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updated {formatDate(material.updatedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/chat-with-notes?materialId=${encodeURIComponent(material.id)}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Open
                  </Link>
                  {confirmingId === material.id ? (
                    <>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={deleting}
                        onClick={() => void handleDeleteMaterial(material.id)}
                      >
                        Confirm
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmingId(null)}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${material.title}`}
                      onClick={() => setConfirmingId(material.id)}
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="library-sessions-heading">
        <div className="mb-4 flex items-center gap-2">
          <MessageCircleIcon className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="library-sessions-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Chat sessions
          </h2>
          <span className="text-sm text-muted-foreground">({sessions.length})</span>
        </div>
        {sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            No chat sessions yet. Start a chat with your notes and it will be saved here.
          </p>
        ) : (
          <ul className="space-y-3">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <span className="block truncate font-medium text-foreground">{session.title}</span>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updated {formatDate(session.updatedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/chat-with-notes/${encodeURIComponent(session.id)}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Open
                  </Link>
                  {confirmingId === session.id ? (
                    <>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={deleting}
                        onClick={() => void handleDeleteSession(session.id)}
                      >
                        Confirm
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmingId(null)}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${session.title}`}
                      onClick={() => setConfirmingId(session.id)}
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}