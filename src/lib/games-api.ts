import type { Game } from "@/types";

export type GameAction =
  | { action: "JOIN" | "LEAVE" | "CANCEL"; gameId: string }
  | { action: "RENAME"; gameId: string; name: string }
  | { action: "HOST"; bookingId: string; sport: string; spots: number; note: string };

/** Sends a change to the server. Gives back the fresh games, or an error to show. */
export async function sendGameAction(body: GameAction): Promise<{ gameId: string; games: Game[] } | { error: string }> {
  try {
    const res = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return res.ok ? data : { error: data.error ?? "That didn't work. Try again." };
  } catch {
    return { error: "You seem to be offline. Check your internet and try again." };
  }
}
