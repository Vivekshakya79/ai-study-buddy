import type { StudyNotes, StudyFlashcards } from "@/lib/ai/services/study-notes";
import type { ConceptExplanation, ExplainerLevel } from "@/lib/ai/services/explainer";
import type { StudyMaterialType } from "./types";

/**
 * Converts a saved study material into the plain text used as chat context
 * (Milestone 9). This is what makes "Chat with this" work: the saved notes,
 * flashcards, explanation, or pasted text is turned back into the same kind of
 * text the tutor already accepts.
 *
 * CLIENT-SAFE — type-only imports, no server code.
 */

const LEVEL_LABELS: Record<ExplainerLevel, string> = {
  beginner: "Beginner (Class 6–8)",
  intermediate: "Intermediate (Class 9–10)",
  advanced: "Advanced (Class 11–12)",
};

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

function flashcardsToText(flashcards: StudyFlashcards): string {
  const lines: string[] = [flashcards.title, ""];
  flashcards.cards.forEach((card, index) => {
    lines.push(`Card ${index + 1}`);
    lines.push(`Q: ${card.front}`);
    lines.push(`A: ${card.back}`);
    lines.push("");
  });
  return lines.join("\n").trim();
}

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

/** Serializes a saved study material into tutor-ready plain text. */
export function materialToChatText(type: StudyMaterialType, content: unknown): string {
  switch (type) {
    case "notes":
      return notesToText(content as StudyNotes);
    case "flashcards":
      return flashcardsToText(content as StudyFlashcards);
    case "explanation":
      return explanationToText(content as ConceptExplanation);
    case "pasted_material":
      return (content as string).trim();
  }
}