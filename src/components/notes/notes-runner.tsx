"use client";

import { useCallback, useState } from "react";
import type { StudyFlashcards, StudyNotes } from "@/lib/ai/services/study-notes";
import { STUDY_MATERIAL_MAX_LENGTH } from "@/lib/ai/services/study-notes";
import { AIRequestError, friendlyAIError } from "@/lib/ai/ui-errors";
import { NotesView } from "@/components/notes/notes-view";
import { FlashcardsView } from "@/components/notes/flashcards-view";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AlertTriangleIcon, BookOpenIcon } from "@/components/ui/icons";

type NotesMode = "notes" | "flashcards";
type NotesPhase = "setup" | "generating" | "viewing";

interface NotesError {
  code: string;
  message: string;
}

/** Flashcard count presets exposed in the UI (the API accepts 1–30). */
const FLASHCARD_COUNTS = [5, 10, 15, 20] as const;

/**
 * Notes & Flashcards runner (client). Owns the state machine
 * (setup → generating → viewing), generation, and error/loading states.
 * Talks ONLY to /api/ai/notes and /api/ai/flashcards — never to providers.
 */
export function NotesRunner() {
  const [phase, setPhase] = useState<NotesPhase>("setup");
  const [mode, setMode] = useState<NotesMode>("notes");
  const [material, setMaterial] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState<number>(10);
  const [notes, setNotes] = useState<StudyNotes | null>(null);
  const [flashcards, setFlashcards] = useState<StudyFlashcards | null>(null);
  const [error, setError] = useState<NotesError | null>(null);

  const generate = useCallback(
    async (modeValue: NotesMode, materialValue: string, topicValue: string, countValue: number) => {
      setError(null);
      setPhase("generating");
      try {
        const endpoint = modeValue === "notes" ? "/api/ai/notes" : "/api/ai/flashcards";
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            material: materialValue,
            topic: topicValue.trim() || undefined,
            ...(modeValue === "flashcards" ? { count: countValue } : {}),
          }),
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { code?: string; message?: string };
          } | null;
          throw new AIRequestError(
            body?.error?.code ?? "unknown",
            body?.error?.message ?? "The study material could not be processed.",
          );
        }

        const body = (await response.json()) as {
          notes?: StudyNotes;
          flashcards?: StudyFlashcards;
        };

        if (modeValue === "notes") {
          if (!body.notes || body.notes.sections.length === 0) {
            throw new AIRequestError("unknown", "The notes came back empty.");
          }
          setNotes(body.notes);
          setFlashcards(null);
        } else {
          if (!body.flashcards || body.flashcards.cards.length === 0) {
            throw new AIRequestError("unknown", "The flashcards came back empty.");
          }
          setFlashcards(body.flashcards);
          setNotes(null);
        }

        setPhase("viewing");
      } catch (err) {
        setError({
          code: err instanceof AIRequestError ? err.code : "unknown",
          message: err instanceof Error ? err.message : "Something went wrong.",
        });
        setPhase("setup");
      }
    },
    [],
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = material.trim();
    if (!trimmed || phase === "generating") return;
    void generate(mode, trimmed, topic, count);
  };

  const handleRetry = () => {
    const trimmed = material.trim();
    if (!trimmed || phase === "generating") return;
    void generate(mode, trimmed, topic, count);
  };

  const handleStartOver = () => {
    setNotes(null);
    setFlashcards(null);
    setError(null);
    setPhase("setup");
  };

  const friendly = error ? friendlyAIError(error.code) : null;

  if (phase === "generating") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-sm">
        <Spinner
          label={mode === "notes" ? "Writing your notes" : "Creating your flashcards"}
          className="text-primary"
        />
        <p className="text-sm text-muted-foreground">
          {mode === "notes"
            ? "Writing your notes from your study material…"
            : "Creating your flashcards from your study material…"}
        </p>
      </div>
    );
  }

  if (phase === "viewing" && notes) {
    return <NotesView notes={notes} onStartOver={handleStartOver} />;
  }

  if (phase === "viewing" && flashcards) {
    return <FlashcardsView flashcards={flashcards} onStartOver={handleStartOver} />;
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
        Create study material
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Paste what you&apos;re studying and we&apos;ll turn it into clear notes
        or flashcards.
      </p>

      {friendly ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm"
        >
          <AlertTriangleIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div className="flex-1">
            <p className="font-medium text-destructive">{friendly.title}</p>
            <p className="text-muted-foreground">{friendly.description}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="notes-mode"
            className="block text-sm font-medium text-foreground"
          >
            What do you want to create?
          </label>
          <div
            id="notes-mode"
            role="radiogroup"
            aria-label="What do you want to create?"
            className="grid gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={mode === "notes"}
              onClick={() => setMode("notes")}
              className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                mode === "notes"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              <span className="block font-medium text-foreground">Notes</span>
              <span className="text-xs text-muted-foreground">
                Summary, key terms, and organized sections
              </span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "flashcards"}
              onClick={() => setMode("flashcards")}
              className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                mode === "flashcards"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              <span className="block font-medium text-foreground">Flashcards</span>
              <span className="text-xs text-muted-foreground">
                Front-and-back cards for active recall
              </span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="notes-material"
            className="block text-sm font-medium text-foreground"
          >
            Study material
          </label>
          <textarea
            id="notes-material"
            value={material}
            onChange={(event) => setMaterial(event.target.value)}
            placeholder="Paste your class notes, a chapter, or a passage you're studying…"
            maxLength={STUDY_MATERIAL_MAX_LENGTH}
            required
            rows={6}
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <p className="text-right text-xs text-muted-foreground">
            {material.length.toLocaleString()} / {STUDY_MATERIAL_MAX_LENGTH.toLocaleString()}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="notes-topic"
              className="block text-sm font-medium text-foreground"
            >
              Topic <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="notes-topic"
              type="text"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. Photosynthesis, The French Revolution…"
              maxLength={200}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>

          {mode === "flashcards" ? (
            <div className="space-y-2">
              <label
                htmlFor="notes-count"
                className="block text-sm font-medium text-foreground"
              >
                Number of flashcards
              </label>
              <select
                id="notes-count"
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {FLASHCARD_COUNTS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={!material.trim()}>
            {mode === "notes" ? "Generate notes" : "Generate flashcards"}
          </Button>
        </div>
      </form>
    </div>
  );
}