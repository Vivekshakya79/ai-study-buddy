"use client";

import { useState } from "react";
import Link from "next/link";
import type { StudyNotes } from "@/lib/ai/services/study-notes";
import { saveStudyMaterial } from "@/lib/persistence/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { BookOpenIcon } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/spinner";

export interface NotesViewProps {
  notes: StudyNotes;
  onStartOver: () => void;
}

/** Renders the notes as plain text so it can be copied anywhere. */
function notesToText(notes: StudyNotes): string {
  const lines: string[] = [notes.title, "", notes.summary, ""];
  for (const section of notes.sections) {
    lines.push(section.heading);
    for (const point of section.points) {
      lines.push(`- ${point}`);
    }
    lines.push("");
  }
  if (notes.keyTerms.length > 0) {
    lines.push("Key terms");
    for (const term of notes.keyTerms) {
      lines.push(`- ${term.term}: ${term.definition}`);
    }
  }
  return lines.join("\n").trim();
}

/**
 * Renders generated study notes: summary, key terms, and sections with bullet
 * points. Includes a "Copy notes" action with a clipboard fallback for
 * browsers without the async Clipboard API.
 */
type SaveState = "idle" | "saving" | "saved" | "error";

export function NotesView({ notes, onStartOver }: NotesViewProps) {
  const [copied, setCopied] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedMaterialId, setSavedMaterialId] = useState<string | null>(null);

  const handleCopy = async () => {
    const text = notesToText(notes);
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
      const material = await saveStudyMaterial({ type: "notes", content: notes });
      setSavedMaterialId(material.id);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <BookOpenIcon className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {notes.title}
            </h2>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? "Copied!" : "Copy notes"}
          </Button>
        </div>

        <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-medium text-foreground">Summary</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {notes.summary}
          </p>
        </div>

        {notes.keyTerms.length > 0 ? (
          <div className="mt-5">
            <p className="text-sm font-medium text-foreground">Key terms</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {notes.keyTerms.map((term) => (
                <li
                  key={term.term}
                  className="rounded-full border border-border bg-accent px-3 py-1 text-xs text-accent-foreground"
                  title={term.definition}
                >
                  <span className="font-semibold">{term.term}</span>
                  <span className="text-muted-foreground"> — {term.definition}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 space-y-5">
          {notes.sections.map((section, index) => (
            <section key={`${section.heading}-${index}`}>
              <h3 className="text-base font-semibold text-foreground">
                {section.heading}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {section.points.map((point, pointIndex) => (
                  <li
                    key={`${point}-${pointIndex}`}
                    className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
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
    </div>
  );
}