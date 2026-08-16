import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  /** Optional decorative icon rendered above the title. */
  icon?: ReactNode;
  title: string;
  description?: string;
  /** Optional action element (e.g. a link/button) rendered below the text. */
  action?: ReactNode;
  className?: string;
}

/**
 * Presentational empty-state block used by `not-found`, future data views,
 * and feature surfaces that have no content yet.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 px-6 py-20 text-center",
        className,
      )}
    >
      {icon ? (
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
        {description ? (
          <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
