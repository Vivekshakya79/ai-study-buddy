import type { Metadata } from "next";
import { NotesRunner } from "@/components/notes/notes-runner";

export const metadata: Metadata = {
  title: "Notes & Flashcards",
  description:
    "Turn your study material into clear notes and flashcards for active recall.",
};

/**
 * Notes & Flashcards page (Milestone 6).
 * Server shell: metadata + layout. All interactivity lives in the client
 * NotesRunner component.
 */
export default function NotesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Notes &amp; Flashcards
        </h1>
        <p className="text-muted-foreground">
          Paste your study material and get clear notes or flashcards to review.
        </p>
      </header>
      <NotesRunner />
    </div>
  );
}