import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  /** Optional eyebrow badge rendered above the title. */
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
}

/**
 * Standard marketing page header: optional eyebrow badge, a single `h1`, and
 * an optional lead paragraph. Renders exactly one `h1` per page.
 */
export function PageHeader({ eyebrow, title, description, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-4 pb-12 pt-16 text-center sm:px-6 sm:pt-20 lg:px-8",
        className,
      )}
    >
      {eyebrow ? <Badge variant="outline">{eyebrow}</Badge> : null}
      <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
        {title}
      </h1>
      {description ? (
        <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
