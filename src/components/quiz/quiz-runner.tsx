"use client";

import { useCallback, useState } from "react";
import type { Quiz, QuizDifficulty } from "@/lib/ai/services/quiz";
import { QUIZ_DIFFICULTIES } from "@/lib/ai/services/quiz";
import { AIRequestError, friendlyAIError } from "@/lib/ai/ui-errors";
import { QuizQuestionCard } from "@/components/quiz/quiz-question-card";
import { QuizResults } from "@/components/quiz/quiz-results";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AlertTriangleIcon, TargetIcon } from "@/components/ui/icons";

type QuizPhase = "setup" | "generating" | "answering" | "results";

interface QuizError {
  code: string;
  message: string;
}

const QUESTION_COUNTS = [3, 5, 8, 10] as const;

/**
 * AI Quiz runner (client). Owns the quiz state machine
 * (setup → generating → answering → results), generation, deterministic
 * scoring, and error/loading states. Talks ONLY to /api/ai/quiz — never to
 * providers.
 */
export function QuizRunner() {
  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [error, setError] = useState<QuizError | null>(null);

  const generateQuiz = useCallback(
    async (topicValue: string, difficultyValue: QuizDifficulty, countValue: number) => {
      setError(null);
      setPhase("generating");
      try {
        const response = await fetch("/api/ai/quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: topicValue,
            difficulty: difficultyValue,
            questionCount: countValue,
          }),
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: { code?: string; message?: string };
          } | null;
          throw new AIRequestError(
            body?.error?.code ?? "unknown",
            body?.error?.message ?? "The quiz could not be generated.",
          );
        }

        const body = (await response.json()) as { quiz?: Quiz };
        if (!body.quiz || body.quiz.questions.length === 0) {
          throw new AIRequestError("unknown", "The quiz came back empty.");
        }

        setQuiz(body.quiz);
        setAnswers([]);
        setCurrentIndex(0);
        setSelectedIndex(null);
        setPhase("answering");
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
    const trimmed = topic.trim();
    if (!trimmed || phase === "generating") return;
    void generateQuiz(trimmed, difficulty, questionCount);
  };

  const handleSelect = (optionIndex: number) => {
    // Lock the answer in — no repeated scoring.
    if (selectedIndex !== null) return;
    setSelectedIndex(optionIndex);
  };

  const handleNext = () => {
    if (selectedIndex === null || !quiz) return;
    const nextAnswers = [...answers];
    nextAnswers[currentIndex] = selectedIndex;
    setAnswers(nextAnswers);
    if (currentIndex + 1 >= quiz.questions.length) {
      setPhase("results");
    } else {
      setCurrentIndex(currentIndex + 1);
      setSelectedIndex(null);
    }
  };

  const handleRestart = () => {
    setQuiz(null);
    setAnswers([]);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setError(null);
    setPhase("setup");
  };

  const friendly = error ? friendlyAIError(error.code) : null;

  if (phase === "generating") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-sm">
        <Spinner label="Generating your quiz" className="text-primary" />
        <p className="text-sm text-muted-foreground">
          Generating your quiz on &ldquo;{topic}&rdquo;…
        </p>
      </div>
    );
  }

  if (phase === "answering" && quiz) {
    const question = quiz.questions[currentIndex];
    return (
      <QuizQuestionCard
        question={question}
        index={currentIndex}
        total={quiz.questions.length}
        selectedIndex={selectedIndex}
        onSelect={handleSelect}
        onNext={handleNext}
      />
    );
  }

  if (phase === "results" && quiz) {
    const score = quiz.questions.reduce(
      (total, question, index) => total + (answers[index] === question.correctIndex ? 1 : 0),
      0,
    );
    return (
      <QuizResults score={score} total={quiz.questions.length} onRestart={handleRestart} />
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <TargetIcon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
        Create a practice quiz
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Tell us what you&apos;re studying and we&apos;ll generate questions to
        test your understanding.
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
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="quiz-topic"
            className="block text-sm font-medium text-foreground"
          >
            Topic
          </label>
          <input
            id="quiz-topic"
            type="text"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="e.g. Photosynthesis, Quadratic equations, The French Revolution…"
            maxLength={200}
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="quiz-difficulty"
              className="block text-sm font-medium text-foreground"
            >
              Difficulty
            </label>
            <select
              id="quiz-difficulty"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as QuizDifficulty)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {QUIZ_DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="quiz-count"
              className="block text-sm font-medium text-foreground"
            >
              Number of questions
            </label>
            <select
              id="quiz-count"
              value={questionCount}
              onChange={(event) => setQuestionCount(Number(event.target.value))}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {QUESTION_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={!topic.trim()}>
            Generate quiz
          </Button>
        </div>
      </form>
    </div>
  );
}