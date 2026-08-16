import Link from "next/link";
import { GraduationCapIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export interface BrandProps {
  /** Site name (passed as a prop to keep this component client-safe). */
  name: string;
  className?: string;
}

/** Brand mark + wordmark used in the header and footer. */
export function Brand({ name, className }: BrandProps) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      aria-label={`${name} — home`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <GraduationCapIcon className="h-5 w-5" />
      </span>
      <span className="text-base font-semibold tracking-tight text-foreground">{name}</span>
    </Link>
  );
}
