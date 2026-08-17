import type { Metadata } from "next";
import { QuizRunner } from "@/components/quiz/quiz-runner";

export const metadata: Metadata = {
  title: "Quizzes & Practice",
  description:
    "Generate a practice quiz on any topic and get instant feedback with explanations.",
};

/**
 * Quizzes & Practice page (Milestone 5).
 * Server shell: metadata + layout. All interactivity lives in the client
 * QuizRunner component.
 */
export default function QuizPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Quizzes &amp; Practice
        </h1>
        <p className="text-muted-foreground">
          Pick a topic and get a practice quiz with instant feedback and
          explanations.
        </p>
      </header>
      <QuizRunner />
    </div>
  );
}