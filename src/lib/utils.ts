/**
 * Lightweight class-name combiner.
 *
 * Intentionally dependency-free: joins truthy class values with a space so
 * components can conditionally compose Tailwind utilities. If class
 * conflict-resolution (tailwind-merge) is ever needed, it can be added here
 * without changing any call sites.
 */

export type ClassValue = string | number | null | undefined | false;

export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
