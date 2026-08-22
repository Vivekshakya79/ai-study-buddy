"use client";

import { useState } from "react";
import Link from "next/link";
import type { ConceptExplanation, ExplainerLevel } from "@/lib/ai/services/explainer";
import { saveStudyMaterial } from "@/lib/persistence/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { LightbulbIcon } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/spinner";

export interface ExplanationViewProps {
  explanation: ConceptExplanation;
  onStartOver: () => void;
}

const LEVEL_LABELS: Record<ExplainerLevel, string> = {
  beginner: "Beginner (Class 6–8)",
  intermediate: "Intermediate (Class 9–10)",
  advanced: "Advanced (Class 11–12)",
};

/** Renders the explanation as plain text so it can be copied anywhere. */
function explanationToText(explanation: ConceptExplanation): string {
  const lines: string[] = [
    `${explanation.concept} (${LEVEL_LABELS[explanation.level]})`,
    "",
    explanation.summary,
    "",
    "Step by step",
  ];
  explanation.steps.forEach((step, index) => {
    lines.push(`${index + 1}. ${step.title}`);
    lines.push(step.content);
    lines.push("");
  });
  lines.push("Examples");
  explanation.examples.forEach((example, index) => {
    lines.push(`${index + 1}. ${example.problem}`);
    lines.push(example.solution);
    lines.push("");
  });
  lines.push("Common mistakes");
  explanation.commonMistakes.forEach((mistake, index) => {
    lines.push(`${index + 1}. ${mistake.mistake}`);
    lines.push(`   Fix: ${mistake.correction}`);
  });
  lines.push("");
  lines.push("Key takeaways");
  explanation.keyTakeaways.forEach((takeaway) => lines.push(`- ${takeaway}`));
  if (explanation.relatedConcepts.length > 0) {
    lines.push("");
    lines.push("Related concepts");
    lines.push(explanation.relatedConcepts.join(", "));
  }
  return lines.join("\n").trim();
}

/**
 * Renders a structured concept explanation: summary, numbered learning steps,
 * worked examples, common mistakes, key takeaways, and related concepts.
 * Includes a "Copy explanation" action with a clipboard fallback for browsers
 * without the async Clipboard API.
 */
type SaveState = "idle" | "saving" | "saved" | "error";

export function ExplanationView({ explanation, onStartOver }: ExplanationViewProps) {
  const [copied, setCopied] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedMaterialId, setSavedMaterialId] = useState<string | null>(null);

  const handleCopy = async () => {
    const text = explanationToText(explanation);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback: select the text in a temporary textarea.
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Leave the button in its default state if copying fails.
    }
  };

  const handleSave = async () => {
    setSaveState("saving");
    try {
      const material = await saveStudyMaterial({ type: "explanation", content: explanation });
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
            <LightbulbIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {explanation.concept}
            </h2>
            <p className="text-sm text-muted-foreground">
              {LEVEL_LABELS[explanation.level]}
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
          {copied ? "Copied!" : "Copy explanation"}
        </Button>
      </div>

      <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-4">
        <p className="text-sm font-medium text-foreground">In simple terms</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {explanation.summary}
        </p>
      </div>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-foreground">Step by step</h3>
        <ol className="mt-3 space-y-4">
          {explanation.steps.map((step, index) => (
            <li key={`${step.title}-${index}`} className="flex gap-3">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  {step.content}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-foreground">Examples</h3>
        <div className="mt-3 space-y-3">
          {explanation.examples.map((example, index) => (
            <div
              key={`${example.problem}-${index}`}
              className="rounded-lg border border-border bg-background p-4"
            >
              <p className="text-sm font-medium text-foreground">{example.problem}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {example.solution}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-foreground">Common mistakes</h3>
        <div className="mt-3 space-y-3">
          {explanation.commonMistakes.map((mistake, index) => (
            <div
              key={`${mistake.mistake}-${index}`}
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-4"
            >
              <p className="text-sm font-medium text-foreground">{mistake.mistake}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Fix: </span>
                {mistake.correction}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-foreground">Key takeaways</h3>
        <ul className="mt-2 space-y-1.5">
          {explanation.keyTakeaways.map((takeaway, index) => (
            <li
              key={`${takeaway}-${index}`}
              className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              <span>{takeaway}</span>
            </li>
          ))}
        </ul>
      </section>

      {explanation.relatedConcepts.length > 0 ? (
        <section className="mt-6">
          <h3 className="text-sm font-medium text-foreground">Related concepts</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {explanation.relatedConcepts.map((related) => (
              <li
                key={related}
                className="rounded-full border border-border bg-accent px-3 py-1 text-xs text-accent-foreground"
              >
                {related}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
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
        <Button type="button" variant="outline" onClick={onStartOver}>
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