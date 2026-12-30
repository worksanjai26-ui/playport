import type { ConversationSummary } from "@/types";

/** Where a chat's photo and name lead: the player's profile, the game, or the arena. */
export function chatLink(c: ConversationSummary): { href: string; label: string } | null {
  if (c.kind === "GROUP") return c.game_id ? { href: `/community/games/${c.game_id}`, label: "game" } : null;
  if (c.kind === "DIRECT") return c.participant_username ? { href: `/community/users/${encodeURIComponent(c.participant_username)}`, label: "profile" } : null;
  return c.venue_slug ? { href: `/venues/${c.venue_slug}`, label: "arena page" } : null;
}
