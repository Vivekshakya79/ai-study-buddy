import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarIcon,
  GithubIcon,
  GraduationCapIcon,
  LightbulbIcon,
  MessageCircleIcon,
  SparklesIcon,
  TargetIcon,
  TrendingUpIcon,
} from "@/components/ui/icons";
import { siteConfig } from "@/lib/site";

/**
 * Landing page (marketing route group, Milestone 2).
 *
 * All content is static, honest copy describing the product vision — no fake
 * data, no fabricated statistics, and no functionality that does not exist
 * yet. Every link navigates to a real route or external project page.
 */

const featurePreview = [
  {
    icon: SparklesIcon,
    title: "AI Tutor",
    description: "Step-by-step explanations tailored to your level.",
  },
  {
    icon: MessageCircleIcon,
    title: "Doubt Solver",
    description: "Clear, focused answers that untangle confusion.",
  },
  {
    icon: TargetIcon,
    title: "Quizzes & Practice",
    description: "Test your understanding and see where to improve.",
  },
  {
    icon: BookOpenIcon,
    title: "Notes & Flashcards",
    description: "Condense chapters for active recall.",
  },
  {
    icon: CalendarIcon,
    title: "Study Planner",
    description: "A balanced routine that fits your schedule.",
  },
  {
    icon: TrendingUpIcon,
    title: "Progress Tracking",
    description: "See your understanding grow over time.",
  },
];

const steps = [
  {
    step: "01",
    title: "Ask your question",
    description:
      "Describe what you're learning or where you're stuck — in your own words, any way you like.",
  },
  {
    step: "02",
    title: "Learn step by step",
    description:
      "Get structured explanations that build understanding from the ground up.",
  },
  {
    step: "03",
    title: "Practice & review",
    description:
      "Reinforce what you learned with quizzes, notes, and flashcards until it sticks.",
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.1),transparent_65%)]">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28 lg:px-8">
          <Badge variant="secondary">Foundation in development</Badge>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Study smarter with your{" "}
            <span className="text-primary">AI Study Buddy</span>
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            {siteConfig.description} Explain, practice, and review — all in one
            place.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/features" className={buttonVariants({ size: "lg" })}>
              Explore features
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/how-it-works"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              How it works
            </Link>
          </div>
        </div>
      </section>

      {/* Features preview */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-4 text-center">
            <Badge variant="outline">Planned capabilities</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything you need to learn deeply
            </h2>
            <p className="text-muted-foreground">
              Built around the way students actually learn — explanation,
              practice, and review.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featurePreview.map((feature) => (
              <Card key={feature.title} className="transition-shadow hover:shadow-md">
                <CardHeader>
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/features"
              className={buttonVariants({ variant: "outline" })}
            >
              View all features
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works preview */}
      <section className="border-t border-border bg-muted/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-4 text-center">
            <Badge variant="outline">How it works</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Three simple steps to mastery
            </h2>
          </div>
          <ol className="mt-12 grid gap-6 sm:grid-cols-3">
            {steps.map((step) => (
              <li
                key={step.step}
                className="relative rounded-xl border border-border bg-card p-6 shadow-sm"
              >
                <span className="text-sm font-semibold text-primary">{step.step}</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 text-center">
            <Link
              href="/how-it-works"
              className={buttonVariants({ variant: "outline" })}
            >
              See how it works in detail
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-10 text-center shadow-sm sm:p-14">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <GraduationCapIcon className="h-6 w-6" />
            </div>
            <h2 className="max-w-xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              The future of studying, built in the open
            </h2>
            <p className="max-w-xl text-muted-foreground">
              AI Study Buddy is under active development. Try the AI Tutor,
              generate a practice quiz, turn your study material into notes and
              flashcards, get a clear explanation of any concept, or chat with
              your notes now, or follow the project on GitHub and help shape
              what gets built next.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/tutor" className={buttonVariants({ size: "lg" })}>
                Try the AI Tutor
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/quiz"
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                <TargetIcon className="h-4 w-4" />
                Try a quiz
              </Link>
              <Link
                href="/notes"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <BookOpenIcon className="h-4 w-4" />
                Make notes
              </Link>
              <Link
                href="/explain"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <LightbulbIcon className="h-4 w-4" />
                Explain a concept
              </Link>
              <Link
                href="/chat-with-notes"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <MessageCircleIcon className="h-4 w-4" />
                Chat with your notes
              </Link>
              <Link
                href={siteConfig.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <GithubIcon className="h-4 w-4" />
                Follow on GitHub
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer note */}
      <section className="border-t border-border bg-muted/40">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center gap-2 px-4 py-8 text-center sm:px-6 lg:px-8">
          <LightbulbIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            This is the project foundation. Learning features are being built
            next — nothing here is fake, and everything shown is real.
          </p>
        </div>
      </section>
    </>
  );
}
