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
 * Primary navigation shown in the site header and footer sitemap.
 * Points to real routes within the (marketing) route group.
 */
export const mainNav: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/tutor", label: "AI Tutor" },
  { href: "/quiz", label: "Quizzes" },
  { href: "/notes", label: "Notes & Flashcards" },
  { href: "/explain", label: "Concept Explainer" },
  { href: "/chat-with-notes", label: "Chat with Notes" },
  { href: "/library", label: "Study Library" },
];
