import { NextResponse } from "next/server";
import { chatNameSchema, hostGameSchema } from "@/lib/validations";
import { getAuthenticatedUser } from "@/services/auth.service";
import { cancelGame, GameError, getGames, hostGame, joinGame, leaveGame, renameGameChat } from "@/services/game.service";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** HOST, JOIN, LEAVE, CANCEL and RENAME. Answers with the fresh list of games. */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return fail("Log in to join a game or invite players.", 401);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Something was missing. Try again.");

  let gameId = typeof body.gameId === "string" ? body.gameId : "";
  if (body.action !== "HOST" && !gameId) return fail("Pick a game first.");
  try {
    if (body.action === "HOST") {
      const parsed = hostGameSchema.safeParse(body);
      if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the details and try again.");
      gameId = await hostGame(user, parsed.data);
    } else if (body.action === "JOIN") await joinGame(user, gameId);
    else if (body.action === "LEAVE") await leaveGame(user, gameId);
    else if (body.action === "CANCEL") await cancelGame(user, gameId);
    else if (body.action === "RENAME") {
      const name = chatNameSchema.safeParse(body.name);
      if (!name.success) return fail(name.error.issues[0]?.message ?? "Type a name for the chat.");
      await renameGameChat(user, gameId, name.data);
    } else return fail("Unknown action.");
  } catch (err) {
    if (err instanceof GameError) return fail(err.message, 409);
    console.error("games", err);
    return fail("That didn't work. Try again.", 500);
  }
  return NextResponse.json({ gameId, games: await getGames(user.userId) });
}
