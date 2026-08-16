import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/marketing/page-header";
import {
  ArrowRightIcon,
  BookOpenIcon,
  MessageCircleIcon,
  SparklesIcon,
} from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How AI Study Buddy works — ask in your own words, learn step by step, then practice and review until it sticks.",
};

const steps = [
  {
    icon: MessageCircleIcon,
    step: "01",
    title: "Ask your question",
    description:
      "Explain what you're learning or where you're stuck, in your own words. It doesn't need to be perfectly phrased — starting matters more than getting it right.",
  },
  {
    icon: SparklesIcon,
    step: "02",
    title: "Learn step by step",
    description:
      "Get structured explanations that build understanding from the ground up, meeting you at your level instead of skipping ahead.",
  },
  {
    icon: BookOpenIcon,
    step: "03",
    title: "Practice & review",
    description:
      "Reinforce what you learned with quizzes, notes, and flashcards — spaced so that knowledge actually sticks long term.",
  },
];

const expectations = [
  "Explanations you can follow, not just answers to copy.",
  "A learning loop that moves from understanding to practice.",
  "Honest feedback about what you know and what needs work.",
  "A study routine that fits your schedule, not a one-size-fits-all plan.",
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.1),transparent_65%)]">
        <PageHeader
          eyebrow="How it works"
          title="Three simple steps to mastery"
          description="AI Study Buddy is designed around the way learning actually happens: explain, practice, and review."
        />
      </section>

      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
          <ol className="grid gap-6 sm:grid-cols-3">
            {steps.map((step) => (
              <li
                key={step.step}
                className="relative rounded-xl border border-border bg-card p-6 shadow-sm"
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <step.icon className="h-5 w-5" />
                </div>
                <span className="mt-4 block text-sm font-semibold text-primary">
                  {step.step}
                </span>
                <h2 className="mt-2 text-lg font-semibold text-foreground">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-10">
            <Badge variant="outline">What to expect</Badge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              Built to teach, not just to answer
            </h2>
            <ul className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
              {expectations.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/features" className={buttonVariants()}>
                Explore the features
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/" className={buttonVariants({ variant: "outline" })}>
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
