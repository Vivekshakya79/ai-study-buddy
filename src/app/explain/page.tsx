import type { Metadata } from "next";
import { ExplainerRunner } from "@/components/explainer/explainer-runner";

export const metadata: Metadata = {
  title: "Concept Explainer",
  description:
    "Get a clear, structured explanation of any concept, tailored to your level.",
};

/**
 * Concept Explainer page (Milestone 7).
 * Server shell: metadata + layout. All interactivity lives in the client
 * ExplainerRunner component.
 */
export default function ExplainPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Concept Explainer
        </h1>
        <p className="text-muted-foreground">
          Enter any concept and get a clear, structured explanation built for
          learning.
        </p>
      </header>
      <ExplainerRunner />
    </div>
  );
}