/**
 * Navigation data — intentionally free of server-only imports so it can be
 * consumed by both Server and Client Components without pulling server
 * dependencies (e.g. zod) into the client bundle.
 */

export type NavItem = {
  href: string;
  label: string;
};

/**
 * Primary navigation shown in the site header.
 * Currently points to landing-page sections (the only route in Milestone 1).
 */
export const mainNav: NavItem[] = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
];
