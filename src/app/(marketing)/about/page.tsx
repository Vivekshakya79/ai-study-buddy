import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/marketing/page-header";
import {
  GraduationCapIcon,
  GithubIcon,
  LightbulbIcon,
  TargetIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "About AI Study Buddy — a student-first study companion being built in the open, with a mission to teach rather than just answer.",
};

const principles = [
  {
    icon: LightbulbIcon,
    title: "Teach, don't just answer",
    description:
      "A study buddy should build understanding. Every feature is designed to explain the reasoning, not hand over a result.",
  },
  {
    icon: TargetIcon,
    title: "Honest by default",
    description:
      "No fake statistics, no inflated claims. What works is labeled working; what's planned is labeled planned.",
  },
  {
    icon: UsersIcon,
    title: "Built for students",
    description:
      "Clear, simple, and focused on reducing confusion — judged by whether it genuinely helps learning, not by how impressive it looks.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.1),transparent_65%)]">
        <PageHeader
          eyebrow="About"
          title="A study companion that teaches"
          description="AI Study Buddy is an open, student-first platform being built to make deep understanding easier — one honest feature at a time."
        />
      </section>

      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
          {/* Mission */}
          <div className="mx-auto max-w-2xl space-y-4 text-center">
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <GraduationCapIcon className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Our mission
            </h2>
            <p className="text-muted-foreground">
              Every student deserves to understand what they study — not just
              to get through it. AI Study Buddy combines step-by-step
              explanations, practice, and review into one simple loop, so
              learning becomes something you can rely on.
            </p>
          </div>

          {/* Principles */}
          <div className="mt-16">
            <h2 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Our principles
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {principles.map((principle) => (
                <div
                  key={principle.title}
                  className="rounded-xl border border-border bg-card p-6 shadow-sm"
                >
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <principle.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    {principle.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {principle.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Built with / open development */}
          <div className="mt-16 rounded-2xl border border-border bg-card p-8 text-center shadow-sm sm:p-10">
            <Badge variant="outline">Open development</Badge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
              Built in the open
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
              AI Study Buddy is built with Next.js, TypeScript, and Tailwind CSS,
              with a provider-agnostic AI layer planned so the best model can
              power it. Development happens in public on GitHub — you can follow
              along, raise issues, and help shape what gets built next.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={siteConfig.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants()}
              >
                <GithubIcon className="h-4 w-4" />
                View on GitHub
              </Link>
              <Link href="/features" className={buttonVariants({ variant: "outline" })}>
                What we&apos;re building
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
