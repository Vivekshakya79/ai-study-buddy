"use client";

import { Button } from "@/components/ui/button";
import { TargetIcon } from "@/components/ui/icons";

export interface QuizResultsProps {
  score: number;
  total: number;
  onRestart: () => void;
}

function resultMessage(percentage: number): string {
  if (percentage === 100) return "Perfect score — outstanding work!";
  if (percentage >= 80) return "Great job — you know this topic well.";
  if (percentage >= 60) return "Solid effort — review the explanations and try again.";
  return "Keep practicing — review the explanations and try again.";
}

/**
 * Final quiz results: deterministic score, percentage, and a restart action.
 */
export function QuizResults({ score, total, onRestart }: QuizResultsProps) {
  const percentage = total === 0 ? 0 : Math.round((score / total) * 100);

  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
      <div
        className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <TargetIcon className="h-7 w-7" />
      </div>
      <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
        {score} of {total} correct
      </h2>
      <p className="mt-1 text-4xl font-bold text-primary">{percentage}%</p>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
        {resultMessage(percentage)}
      </p>
      <div className="mt-6">
        <Button type="button" onClick={onRestart}>
          Start another quiz
        </Button>
      </div>
    </div>
  );
}