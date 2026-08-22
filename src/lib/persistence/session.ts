import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { OWNER_ID_LENGTH } from "./limits";

/**
 * Anonymous browser-scoped owner identity (Milestone 9).
 *
 * Each browser gets a cryptographically random, unguessable owner id stored in
 * an HTTP-only cookie. All persisted data is scoped to that id, so a student's
 * saved materials and chat sessions are private to their browser with no
 * account required. The id is never exposed to client JavaScript.
 *
 * SERVER-SIDE ONLY — never import this module from a Client Component.
 */

/** Name of the HTTP-only cookie holding the anonymous owner id. */
export const ANONYMOUS_OWNER_COOKIE = "asb_owner";

/** Cookie lifetime in seconds (1 year). */
export const OWNER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const OWNER_ID_PATTERN = /^[a-f0-9]{64}$/;

/** True when the value looks like a server-generated owner id (64 hex chars). */
export function isValidOwnerId(value: string): boolean {
  return OWNER_ID_PATTERN.test(value);
}

/**
 * Reads the current anonymous owner id without creating one. Returns null when
 * the cookie is absent or malformed. Safe to call from Server Components
 * (read-only — never calls `cookieStore.set`).
 */
export async function getAnonymousOwner(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(ANONYMOUS_OWNER_COOKIE)?.value;
  if (!value || !isValidOwnerId(value)) return null;
  return value;
}

/**
 * Returns the existing anonymous owner id or generates and persists a new one.
 * Only call from Route Handlers / Server Actions where `cookieStore.set` is
 * allowed.
 */
export async function getOrCreateAnonymousOwner(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(ANONYMOUS_OWNER_COOKIE)?.value;
  if (existing && isValidOwnerId(existing)) return existing;
  const ownerId = randomBytes(OWNER_ID_LENGTH / 2).toString("hex");
  cookieStore.set(ANONYMOUS_OWNER_COOKIE, ownerId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OWNER_COOKIE_MAX_AGE,
  });
  return ownerId;
}