import type { Metadata } from "next";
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
import { PageHeader } from "@/components/marketing/page-header";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarIcon,
  MessageCircleIcon,
  SparklesIcon,
  TargetIcon,
  TrendingUpIcon,
} from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Features",
  description:
    "The capabilities planned for AI Study Buddy — AI tutor, doubt solving, quizzes and practice, notes and flashcards, study planning, and progress tracking.",
};

/**
 * Features page. Honest copy describing planned capabilities — explicitly
 * labeled as on the roadmap, never presented as already working.
 */
const features = [
  {
    icon: SparklesIcon,
    title: "AI Tutor",
    description:
      "Step-by-step explanations that meet you at your level. Walk through concepts from first principles so you understand the reasoning — not just the answer.",
  },
  {
    icon: MessageCircleIcon,
    title: "Doubt Solver",
    description:
      "Ask any question in your own words and get a clear, focused answer that untangles exactly where you're stuck.",
  },
  {
    icon: TargetIcon,
    title: "Quizzes & Practice",
    description:
      "Adaptive practice that tests your understanding and shows precisely which topics need more work.",
  },
  {
    icon: BookOpenIcon,
    title: "Notes & Flashcards",
    description:
      "Turn dense chapters into concise notes and flashcards designed for active recall and spaced review.",
  },
  {
    icon: CalendarIcon,
    title: "Study Planner",
    description:
      "Plan balanced study sessions and keep a consistent routine that fits around your schedule.",
  },
  {
    icon: TrendingUpIcon,
    title: "Progress Tracking",
    description:
      "Clear, honest insights into how your understanding grows over time — no vanity metrics.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.1),transparent_65%)]">
        <PageHeader
          eyebrow="Planned capabilities"
          title="Features"
          description="AI Study Buddy is being built around the way students actually learn — explanation, practice, and review. These capabilities are on the roadmap and will arrive incrementally."
        />
      </section>

      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Six core capabilities
            </h2>
            <p className="text-muted-foreground">
              Each one designed to move you from confusion to confidence.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

          <div className="mt-16 rounded-2xl border border-border bg-card p-8 text-center shadow-sm sm:p-10">
            <Badge variant="secondary">Roadmap</Badge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              These features are being built, not faked
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
              Each capability will be delivered as a real, working feature —
              powered by a pluggable AI provider — and verified before it ships.
              Nothing here is claimed to work until it does.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/" className={buttonVariants({ variant: "outline" })}>
                Back to home
              </Link>
              <Link href="/how-it-works" className={buttonVariants()}>
                See how it works
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
