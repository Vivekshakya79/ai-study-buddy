"use client";

import type { QuizQuestion } from "@/lib/ai/services/quiz";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface QuizQuestionCardProps {
  question: QuizQuestion;
  index: number;
  total: number;
  /** The user's locked-in answer index, or null before they answer. */
  selectedIndex: number | null;
  onSelect: (optionIndex: number) => void;
  /** Advances to the next question (or results on the last question). */
  onNext: () => void;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

/**
 * Renders a single quiz question with four options. Once an option is
 * selected it is locked in (no repeated scoring): the correct option is
 * highlighted, a wrong pick is shown in red, and the explanation appears.
 */
export function QuizQuestionCard({
  question,
  index,
  total,
  selectedIndex,
  onSelect,
  onNext,
}: QuizQuestionCardProps) {
  const answered = selectedIndex !== null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-muted-foreground">
          Question {index + 1} of {total}
        </p>
        <span
          className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
          aria-hidden="true"
        >
          {Math.round(((index + 1) / total) * 100)}%
        </span>
      </div>

      <h2 className="text-lg font-semibold leading-relaxed text-foreground">
        {question.prompt}
      </h2>

      <div className="mt-5 space-y-2" role="group" aria-label="Answer options">
        {question.options.map((option, optionIndex) => {
          const isSelected = selectedIndex === optionIndex;
          const isCorrect = optionIndex === question.correctIndex;
          return (
            <button
              key={optionIndex}
              type="button"
              disabled={answered}
              onClick={() => onSelect(optionIndex)}
              aria-pressed={isSelected}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default",
                !answered &&
                  "border-border bg-background text-foreground hover:border-primary/50 hover:bg-accent/50",
                answered && isCorrect && "border-success bg-success/10 text-foreground",
                answered && isSelected && !isCorrect && "border-destructive bg-destructive/10 text-foreground",
                answered && !isSelected && !isCorrect && "border-border bg-background text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  answered && isCorrect && "border-success text-success",
                  answered && isSelected && !isCorrect && "border-destructive text-destructive",
                  !answered && "border-border text-muted-foreground",
                )}
                aria-hidden="true"
              >
                {OPTION_LABELS[optionIndex]}
              </span>
              <span className="flex-1">{option}</span>
              {answered && isCorrect ? (
                <span className="text-xs font-semibold text-success">Correct</span>
              ) : null}
              {answered && isSelected && !isCorrect ? (
                <span className="text-xs font-semibold text-destructive">Incorrect</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className="mt-5 rounded-lg border border-border bg-muted/50 p-4">
          <p className="text-sm font-semibold text-foreground">Explanation</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {question.explanation}
          </p>
        </div>
      ) : null}

      <div className="mt-5 flex justify-end">
        {answered ? (
          <Button type="button" onClick={onNext}>
            {index + 1 === total ? "See results" : "Next question"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}