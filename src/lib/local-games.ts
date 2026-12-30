import fs from "node:fs";
import path from "node:path";
import { sampleGames } from "@/lib/sample-games";
import type { ChatMessage, Game } from "@/types";

/** Games and their chats, kept in a file while Supabase isn't set up (local testing). */
export interface LocalGame extends Game {
  messages: ChatMessage[];
}

const GAMES_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".playport-portal-games.json");

function readStored(): LocalGame[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(GAMES_PATH, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Every game: the ones somebody changed, then the untouched sample ones. */
export function readLocalGames(): LocalGame[] {
  const stored = readStored();
  const known = new Set(stored.map((g) => g.id));
  const samples = sampleGames().filter((g) => !known.has(g.id));
  return [...stored, ...samples.map((g) => ({ ...g, messages: [noteFor(g, `${g.players[0]?.name} created the game`)] }))];
}

export function saveLocalGame(game: LocalGame): void {
  fs.writeFileSync(GAMES_PATH, JSON.stringify([game, ...readStored().filter((g) => g.id !== game.id)], null, 2), "utf8");
}

export function noteFor(game: Pick<Game, "chat_id" | "host_id">, body: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    conversation_id: game.chat_id,
    sender_id: game.host_id,
    sender_name: "",
    body,
    is_read: true,
    is_note: true,
    created_at: new Date().toISOString(),
  };
}
