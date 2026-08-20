"use client";

import { useCallback, useState } from "react";
import type { ConceptExplanation, ExplainerLevel } from "@/lib/ai/services/explainer";
import { EXPLAINER_LEVELS } from "@/lib/ai/services/explainer";
import { AIRequestError, friendlyAIError } from "@/lib/ai/ui-errors";
import { ExplanationView } from "@/components/explainer/explanation-view";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AlertTriangleIcon, LightbulbIcon } from "@/components/ui/icons";

type ExplainerPhase = "setup" | "generating" | "viewing";

interface ExplainerError {
  code: string;
  message: string;
}

const LEVEL_LABELS: Record<ExplainerLevel, string> = {
  beginner: "Beginner (Class 6–8)",
  intermediate: "Intermediate (Class 9–10)",
  advanced: "Advanced (Class 11–12)",
};

/**
 * Concept Explainer runner (client). Owns the state machine
 * (setup → generating → viewing), generation, and error/loading states.
 * Talks ONLY to /api/ai/explain — never to providers.
 */
export function ExplainerRunner() {
  const [phase, setPhase] = useState<ExplainerPhase>("setup");
  const [concept, setConcept] = useState("");
  const [level, setLevel] = useState<ExplainerLevel>("intermediate");
  const [explanation, setExplanation] = useState<ConceptExplanation | null>(null);
  const [error, setError] = useState<ExplainerError | null>(null);

  const explain = useCallback(
    async (conceptValue: string, levelValue: ExplainerLevel) => {
      setError(null);
      setPhase("generating");
      try {
        const response = await fetch("/api/ai/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ concept: conceptValue, level: levelValue }),
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { code?: string; message?: string };
          } | null;
          throw new AIRequestError(
            body?.error?.code ?? "unknown",
            body?.error?.message ?? "The concept could not be explained.",
          );
        }

        const body = (await response.json()) as { explanation?: ConceptExplanation };
        if (!body.explanation || body.explanation.steps.length === 0) {
          throw new AIRequestError("unknown", "The explanation came back empty.");
        }

        setExplanation(body.explanation);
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
    const trimmed = concept.trim();
    if (!trimmed || phase === "generating") return;
    void explain(trimmed, level);
  };

  const handleRetry = () => {
    const trimmed = concept.trim();
    if (!trimmed || phase === "generating") return;
    void explain(trimmed, level);
  };

  const handleStartOver = () => {
    setExplanation(null);
    setError(null);
    setPhase("setup");
  };

  const friendly = error ? friendlyAIError(error.code) : null;

  if (phase === "generating") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-sm">
        <Spinner label="Explaining this concept" className="text-primary" />
        <p className="text-sm text-muted-foreground">
          Explaining &ldquo;{concept}&rdquo;…
        </p>
      </div>
    );
  }

  if (phase === "viewing" && explanation) {
    return <ExplanationView explanation={explanation} onStartOver={handleStartOver} />;
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <LightbulbIcon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
        Explain a concept
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Tell us what you&apos;re trying to understand and we&apos;ll break it
        down step by step.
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
            htmlFor="explain-concept"
            className="block text-sm font-medium text-foreground"
          >
            Concept
          </label>
          <input
            id="explain-concept"
            type="text"
            value={concept}
            onChange={(event) => setConcept(event.target.value)}
            placeholder="e.g. Photosynthesis, Quadratic equations, The French Revolution…"
            maxLength={200}
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="explain-level"
            className="block text-sm font-medium text-foreground"
          >
            Level
          </label>
          <select
            id="explain-level"
            value={level}
            onChange={(event) => setLevel(event.target.value as ExplainerLevel)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {EXPLAINER_LEVELS.map((option) => (
              <option key={option} value={option}>
                {LEVEL_LABELS[option]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={!concept.trim()}>
            Explain it to me
          </Button>
        </div>
      </form>
    </div>
  );
}