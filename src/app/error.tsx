"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/error-state";

/**
 * Root error boundary (Next.js 16: uses `retry` to re-render the segment).
 * Rendered in place of the page when an uncaught error is thrown.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // Log to the console (an error-reporting service would hook in here).
    console.error("[AI Study Buddy] Unhandled error:", error);
  }, [error]);

  return (
    <ErrorState
      title="Something went wrong"
      description="An unexpected error occurred while loading this page. Please try again."
      actionLabel="Try again"
      onAction={retry}
    />
  );
}
