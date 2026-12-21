import { z } from "zod";

/** Every player picks their own @username. It is unique, case-insensitive and stored lowercase. */
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;

/** Names nobody can take, so no one can pose as PlayPort staff. */
const RESERVED = new Set([
  "admin", "administrator", "playport", "support", "help", "owner", "owners", "staff",
  "team", "official", "moderator", "mod", "root", "system", "api", "login", "register",
  "signup", "profile", "settings", "about", "explore", "community", "messages", "bookings",
]);

/** Lowercase, trims spaces and a leading "@" (people often type it). */
export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

/** Plain-language reason a username can't be used, or null when it's fine. */
export function usernameProblem(raw: string): string | null {
  const u = normalizeUsername(raw);
  if (u.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`;
  if (u.length > USERNAME_MAX) return `Use ${USERNAME_MAX} characters or fewer.`;
  if (!/^[a-z0-9._]+$/.test(u)) return "Use only letters, numbers, dots (.) and underscores (_).";
  if (/^[._]|[._]$/.test(u)) return "Start and end with a letter or number.";
  if (/\.\./.test(u)) return "Don't put two dots in a row.";
  if (RESERVED.has(u)) return "That username is reserved. Try another.";
  return null;
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .superRefine((u, ctx) => {
    const problem = usernameProblem(u);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

/** Sports players can pick at sign-up and in their profile. */
export const SPORT_CHOICES = [
  "Football",
  "Cricket",
  "Badminton",
  "Tennis",
  "Basketball",
  "Swimming",
  "Volleyball",
  "Table Tennis",
  "Pickleball",
  "Esports",
  "Gym & Fitness",
  "Bowling",
] as const;

export const favoriteSportsSchema = z
  .array(z.string().trim().max(40))
  .min(1, "Pick at least one sport you play.")
  .max(12);
