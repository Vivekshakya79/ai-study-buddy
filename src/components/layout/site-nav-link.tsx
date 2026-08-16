"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface SiteNavLinkProps {
  href: string;
  label: string;
  /** Larger touch target + text for the mobile menu. */
  mobile?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * Navigation link that highlights the current route and announces it to
 * assistive tech via `aria-current="page"`. Client component (uses
 * `usePathname`); receives plain string props to keep the client bundle clean.
 */
export function SiteNavLink({
  href,
  label,
  mobile = false,
  onClick,
  className,
}: SiteNavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        mobile ? "px-3 py-2.5 text-base" : "px-3 py-2 text-sm",
        isActive
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      {label}
    </Link>
  );
}
