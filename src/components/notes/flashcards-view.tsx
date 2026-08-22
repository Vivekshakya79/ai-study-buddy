"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import type { StudyFlashcards } from "@/lib/ai/services/study-notes";
import { saveStudyMaterial } from "@/lib/persistence/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { ArrowRightIcon, BookOpenIcon } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/spinner";

export interface FlashcardsViewProps {
  flashcards: StudyFlashcards;
  onStartOver: () => void;
}

/**
 * Flashcard study view. Shows one card at a time; the card is a real button so
 * it flips on click/tap and on Space/Enter (native button behavior). Tracks how
 * many distinct cards have been flipped ("studied") and offers Prev/Next
 * navigation plus a progress indicator.
 */
type SaveState = "idle" | "saving" | "saved" | "error";

export function FlashcardsView({ flashcards, onStartOver }: FlashcardsViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [studied, setStudied] = useState<ReadonlySet<number>>(new Set());
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedMaterialId, setSavedMaterialId] = useState<string | null>(null);

  const total = flashcards.cards.length;
  const card = flashcards.cards[currentIndex];

  const handleFlip = useCallback(() => {
    setFlipped((wasFlipped) => {
      const nowFlipped = !wasFlipped;
      if (nowFlipped) {
        setStudied((prev) => {
          if (prev.has(currentIndex)) return prev;
          const next = new Set(prev);
          next.add(currentIndex);
          return next;
        });
      }
      return nowFlipped;
    });
  }, [currentIndex]);

  const handlePrev = () => {
    if (currentIndex === 0) return;
    setCurrentIndex(currentIndex - 1);
    setFlipped(false);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= total) return;
    setCurrentIndex(currentIndex + 1);
    setFlipped(false);
  };

  const handleSave = async () => {
    setSaveState("saving");
    try {
      const material = await saveStudyMaterial({ type: "flashcards", content: flashcards });
      setSavedMaterialId(material.id);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <BookOpenIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {flashcards.title}
            </h2>
            <p className="text-sm text-muted-foreground">
              Card {currentIndex + 1} of {total}
            </p>
          </div>
        </div>
        <span
          className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
          aria-hidden="true"
        >
          {studied.size} studied
        </span>
      </div>

      <button
        type="button"
        onClick={handleFlip}
        aria-pressed={flipped}
        aria-label={
          flipped
            ? `Card ${currentIndex + 1} back. Click to flip to the front.`
            : `Card ${currentIndex + 1} front. Click to flip to the back.`
        }
        className="mt-6 flex min-h-64 w-full flex-col items-center justify-center gap-4 rounded-xl border border-border bg-background px-6 py-10 text-center transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {flipped ? (
          <>
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Back
            </span>
            <span className="max-w-xl text-lg leading-relaxed text-foreground">
              {card.back}
            </span>
          </>
        ) : (
          <>
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Front
            </span>
            <span className="max-w-xl text-lg leading-relaxed text-foreground">
              {card.front}
            </span>
          </>
        )}
        <span className="text-xs text-muted-foreground">
          {flipped ? "Click to flip back" : "Click to flip"}
        </span>
      </button>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          Previous
        </Button>
        <Button
          type="button"
          onClick={handleNext}
          disabled={currentIndex + 1 >= total}
        >
          Next
          <ArrowRightIcon className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        {saveState === "saved" && savedMaterialId ? (
          <Link
            href={`/chat-with-notes?materialId=${encodeURIComponent(savedMaterialId)}`}
            className={buttonVariants({ size: "md" })}
          >
            Chat with this
          </Link>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleSave()}
            disabled={saveState === "saving"}
          >
            {saveState === "saving" ? <Spinner label="Saving" /> : null}
            {saveState === "saving" ? "Saving…" : "Save to library"}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onStartOver}>
          Start over
        </Button>
      </div>
      {saveState === "error" ? (
        <p role="alert" className="mt-3 text-right text-sm text-destructive">
          Couldn&apos;t save. Please try again.
        </p>
      ) : null}
    </div>
  );
}