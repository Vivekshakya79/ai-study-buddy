import type { Metadata } from "next";
import { TutorChat } from "@/components/tutor/tutor-chat";

export const metadata: Metadata = {
  title: "AI Tutor",
  description:
    "Chat with your AI Study Buddy tutor — step-by-step explanations tailored to your level.",
};

/**
 * AI Tutor page (Milestone 4).
 * Server shell: metadata + layout. All interactivity lives in the client
 * TutorChat component.
 */
export default function TutorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">AI Tutor</h1>
        <p className="text-muted-foreground">
          Ask anything you&apos;re learning. Your tutor explains step by step, at
          your level.
        </p>
      </header>
      <TutorChat />
    </div>
  );
}