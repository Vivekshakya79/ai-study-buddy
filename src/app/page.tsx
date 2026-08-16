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
 * Marketing landing page (Milestone 1 shell).
 *
 * All content is static, honest copy describing the product vision — no fake
 * data, no fabricated statistics, and no functionality that does not exist
 * yet. Every link navigates to a real destination (page section or the
 * project repository).
 */

const features = [
  {
    icon: SparklesIcon,
    title: "AI Tutor",
    description:
      "Step-by-step explanations tailored to your level, so you actually understand — not just memorize.",
  },
  {
    icon: MessageCircleIcon,
    title: "Doubt Solver",
    description:
      "Ask any question in your own words and get clear, focused answers that untangle confusion.",
  },
  {
    icon: TargetIcon,
    title: "Quizzes & Practice",
    description:
      "Test your understanding with adaptive practice and see exactly where you need more work.",
  },
  {
    icon: BookOpenIcon,
    title: "Notes & Flashcards",
    description:
      "Turn dense chapters into concise notes and flashcards designed for active recall.",
  },
  {
    icon: CalendarIcon,
    title: "Study Planner",
    description:
      "Plan balanced study sessions and stay consistent with a routine that fits your schedule.",
  },
  {
    icon: TrendingUpIcon,
    title: "Progress Tracking",
    description:
      "Watch your understanding grow over time with clear, honest progress insights.",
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
            <Link href="/#features" className={buttonVariants({ size: "lg" })}>
              Explore features
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/#how-it-works"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              How it works
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-4 text-center">
            <Badge variant="outline">Planned capabilities</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything you need to learn deeply
            </h2>
            <p className="text-muted-foreground">
              AI Study Buddy is being built around the way students actually
              learn — explanation, practice, and review. These capabilities are
              on the roadmap and will arrive incrementally.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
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
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-t border-border bg-muted/40"
      >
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
              AI Study Buddy is under active development. Follow the project on
              GitHub for updates and help shape what gets built next.
            </p>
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
