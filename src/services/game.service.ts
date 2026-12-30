import { canEditMessage } from "@/lib/edit-message";
import type { z } from "zod";
import { fewestPlayers, gameName, sportsAt, whyCantJoin, whyCantLeave } from "@/lib/games";
import { hoursOf, toInviteBooking, type BookingRow } from "@/lib/invites";
import { noteFor, readLocalGames, saveLocalGame, type LocalGame } from "@/lib/local-games";
import { findLocalPortalAccountAsync } from "@/lib/portal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomerBookings } from "@/services/booking.service";
import { getVenueByIdOrSlug } from "@/services/venue.service";
import type { hostGameSchema } from "@/lib/validations";
import type { AuthenticatedContext } from "@/services/auth.service";
import { attachmentPreview, type VoiceInfo } from "@/lib/voice";
import type { AttachmentType, ConversationSummary, Game, GamePlayer } from "@/types";

const HOUR = 3_600_000;
const endOf = (g: Pick<Game, "start_at" | "hours">) => new Date(g.start_at).getTime() + g.hours * HOUR;

/** A reason the player should read, as opposed to something breaking. */
export class GameError extends Error {}

interface GameRow {
  id: string;
  conversation_id: string;
  host_id: string;
  venue_id: string;
  booking_id: string | null;
  sport: string;
  start_at: string;
  hours: number;
  spots: number;
  total_cost: number;
  note: string;
  status: Game["status"];
  game_players: { user_id: string; joined_at: string }[];
}

const GAME_COLUMNS =
  "id, conversation_id, host_id, venue_id, booking_id, sport, start_at, hours, spots, total_cost, note, status, game_players(user_id, joined_at)";

/** Adds the arena, the players' names. */
async function fillIn(rows: GameRow[]): Promise<Game[]> {
  if (rows.length === 0) return [];
  // Players can't read each other's account rows, so names come from the server's own access.
  const admin = createAdminSupabaseClient();
  const userIds = [...new Set(rows.flatMap((g) => [g.host_id, ...g.game_players.map((p) => p.user_id)]))];
  const venueIds = [...new Set(rows.map((g) => g.venue_id))];
  const [venues, users, chats] = await Promise.all([
    Promise.all(venueIds.map(async (id) => (await getVenueByIdOrSlug(id)).venue)),
    admin?.from("users").select("id, full_name, username, avatar_url").in("id", userIds),
    admin?.from("conversations").select("id, title").in("id", rows.map((g) => g.conversation_id)),
  ]);
  const people = new Map((users?.data ?? []).map((u) => [u.id as string, u]));
  const titles = new Map((chats?.data ?? []).map((c) => [c.id as string, c.title as string | null]));

  return rows.flatMap((g) => {
    const venue = venues.find((v) => v?.id === g.venue_id);
    if (!venue) return [];
    const players = [...g.game_players]
      .sort((a, b) => Number(b.user_id === g.host_id) - Number(a.user_id === g.host_id) || a.joined_at.localeCompare(b.joined_at))
      .map((p): GamePlayer => {
        const u = people.get(p.user_id);
        return { id: p.user_id, name: u?.full_name ?? "Player", username: u?.username ?? null, avatar_url: u?.avatar_url ?? null };
      });
    return [
      {
        id: g.id,
        chat_id: g.conversation_id,
        chat_name: titles.get(g.conversation_id) ?? gameName(g.sport, g.start_at),
        host_id: g.host_id,
        venue: { id: venue.id, slug: venue.slug, name: venue.name, locality: venue.locality, primary_image_url: venue.primary_image_url },
        sport: g.sport,
        start_at: g.start_at,
        hours: g.hours,
        spots: g.spots,
        total_cost: g.total_cost,
        note: g.note,
        status: g.status,
        booking_id: g.booking_id,
        players,
      },
    ];
  });
}

/** Games you can join, soonest first, plus every one you're in until it ends (cancelled ones too). */
export async function getGames(userId?: string, venueId?: string): Promise<Game[]> {
  const now = Date.now();
  let games: Game[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase || !userId) return [];
    let query = supabase
      .from("games")
      .select(GAME_COLUMNS)
      .gt("start_at", new Date(now - 4 * HOUR).toISOString())
      .order("start_at")
      .limit(100);
    if (venueId) query = query.eq("venue_id", venueId);
    // An error means migrations 0010 and 0012 haven't been run yet: no games to show.
    const { data } = await query;
    games = await fillIn((data ?? []) as GameRow[]);
  } else {
    games = readLocalGames()
      .filter((g) => !venueId || g.venue.id === venueId)
      .map(withoutMessages);
  }
  return games
    .filter((g) =>
      g.players.some((p) => p.id === userId) ? endOf(g) > now : g.status === "OPEN" && new Date(g.start_at).getTime() > now
    )
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
}

function withoutMessages(g: LocalGame): Game {
  const { messages, ...game } = g;
  void messages;
  return game;
}

const chatPhoto = (g: Game) => g.venue.primary_image_url;

/** The chats of the games a player is in, while Supabase isn't set up. */
export function localGameChats(userId?: string): ConversationSummary[] {
  if (!userId) return [];
  return readLocalGames()
    .filter((g) => g.players.some((p) => p.id === userId))
    .map((g) => {
      const last = g.messages[g.messages.length - 1];
      return {
        id: g.chat_id,
        kind: "GROUP" as const,
        title: g.chat_name,
        subtitle: g.venue.name,
        avatar_url: chatPhoto(g),
        venue_slug: g.venue.slug,
        game_id: g.id,
        unread_count: 0,
        last_message_preview: last?.body || attachmentPreview(last?.attachment_type),
        last_message_at: last?.created_at ?? g.start_at,
        messages: g.messages.map((m) =>
          m.sender_id === userId && !m.is_note
            ? { ...m, sender_id: "self", sender_name: "You" }
            : { ...m, sender_photo: g.players.find((p) => p.id === m.sender_id)?.avatar_url ?? null }
        ),
      };
    });
}

/** Adds the arena photo, players' names and game link to group chats read from the database. */
export async function completeGroupChats(chats: ConversationSummary[]): Promise<ConversationSummary[]> {
  const ids = chats.filter((c) => c.kind === "GROUP").map((c) => c.id);
  if (ids.length === 0) return chats;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return chats;
  const { data } = await supabase.from("games").select(GAME_COLUMNS).in("conversation_id", ids);
  const games = await fillIn((data ?? []) as GameRow[]);
  // Someone who has left still has messages here, so look up every sender.
  const senders = [...new Set(chats.filter((c) => c.kind === "GROUP").flatMap((c) => c.messages.map((m) => m.sender_id)))].filter((s) => s !== "self");
  const { data: users } = (await createAdminSupabaseClient()?.from("users").select("id, full_name, avatar_url").in("id", senders)) ?? { data: [] };
  const people = new Map((users ?? []).map((u) => [u.id as string, u]));
  return chats.map((c) => {
    if (c.kind !== "GROUP") return c;
    const game = games.find((g) => g.chat_id === c.id);
    return {
      ...c,
      subtitle: game?.venue.name ?? c.title,
      avatar_url: game ? chatPhoto(game) : c.avatar_url,
      game_id: game?.id ?? null,
      messages: c.messages.map((m) => ({
        ...m,
        sender_name: people.get(m.sender_id)?.full_name ?? m.sender_name,
        sender_photo: people.get(m.sender_id)?.avatar_url ?? null,
      })),
    };
  });
}

/** Saves a message to a local group chat; null when this isn't one the player is in. */
export function addLocalGameMessage(
  user: AuthenticatedContext,
  chatId: string,
  message: { body: string; attachmentUrl?: string | null; attachmentType?: AttachmentType | null; voice?: VoiceInfo; replyTo?: string | null }
) {
  const game = readLocalGames().find((g) => g.chat_id === chatId && g.players.some((p) => p.id === user.userId));
  if (!game) return null;
  const saved = {
    id: crypto.randomUUID(),
    conversation_id: chatId,
    sender_id: user.userId,
    sender_name: user.fullName,
    body: message.body,
    attachment_url: message.attachmentUrl ?? null,
    attachment_type: message.attachmentType ?? null,
    ...(message.voice ? { voice_seconds: message.voice.seconds, voice_bars: message.voice.bars } : {}),
    reply_to: message.replyTo ?? null,
    is_read: true,
    created_at: new Date().toISOString(),
  };
  saveLocalGame({ ...game, messages: [...game.messages, saved] });
  return { ...saved, sender_id: "self", sender_name: "You" };
}

/** Deletes the player's own message from a local group chat, for everyone. False when it isn't theirs. */
export function deleteLocalGameMessage(userId: string, messageId: string): boolean {
  const mine = (m: { id: string; sender_id: string; is_note?: boolean }) => m.id === messageId && m.sender_id === userId && !m.is_note;
  const game = readLocalGames().find((g) => g.messages.some(mine));
  if (!game) return false;
  saveLocalGame({ ...game, messages: game.messages.filter((m) => !mine(m)) });
  return true;
}

/** Changes the words of the player's own recent message in a local group chat. Null when it can't be edited. */
export function editLocalGameMessage(userId: string, messageId: string, body: string): string | null {
  const mine = (m: { id: string; sender_id: string }) => m.id === messageId && m.sender_id === userId;
  const game = readLocalGames().find((g) => g.messages.some(mine));
  const message = game?.messages.find(mine);
  if (!game || !message || !canEditMessage(message, Date.now())) return null;
  const edited_at = new Date().toISOString();
  saveLocalGame({ ...game, messages: game.messages.map((m) => (mine(m) ? { ...m, body, edited_at } : m)) });
  return edited_at;
}

/** Runs one of the functions from migrations 0010 and 0012 as the signed-in player. */
async function callDatabase(fn: string, args: Record<string, unknown>): Promise<unknown> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) throw new GameError("Games can't be reached right now. Try again in a minute.");
  const { data, error } = await supabase.rpc(fn, args);
  if (!error) return data;
  if (error.code === "PGRST202") throw new GameError("Games aren't switched on yet.");
  // P0001 and 28000 are our own messages; anything else isn't for players to read.
  throw new GameError(["P0001", "28000"].includes(error.code) ? error.message : "That didn't work. Try again.");
}

function findLocal(gameId: string): LocalGame {
  const game = readLocalGames().find((g) => g.id === gameId);
  if (!game) throw new GameError("This game isn't here any more.");
  return game;
}

/** Publishes a paid booking as a game others can join. The arena, time and price come from the booking. */
export async function hostGame(user: AuthenticatedContext, input: z.infer<typeof hostGameSchema>): Promise<string> {
  const rows = (await getCustomerBookings(user.userId)) as BookingRow[];
  const row = rows.find((b) => b.id === input.bookingId);
  const booking = row && toInviteBooking(row);
  if (!booking) throw new GameError("Only a paid and confirmed booking that hasn't started can have an invite.");
  if (!sportsAt(booking.categorySlug).includes(input.sport)) throw new GameError("Pick a sport this arena has.");
  if (input.spots > booking.places) throw new GameError(`This booking is for up to ${booking.places} players.`);
  const fewest = fewestPlayers(input.sport, booking.places);
  if (input.spots < fewest) throw new GameError(`${input.sport} needs at least ${fewest} players.`);
  const chat_name = gameName(input.sport, booking.start_at);

  if (isSupabaseConfigured()) {
    return (await callDatabase("publish_invite", {
      p_booking_id: booking.id,
      p_sport: input.sport,
      p_spots: input.spots,
      p_note: input.note,
      p_name: chat_name,
    })) as string;
  }

  // Sample bookings are the same for everyone here, so the host is part of the check.
  if (readLocalGames().some((g) => g.booking_id === booking.id && g.host_id === user.userId && g.status === "OPEN")) {
    throw new GameError("You already published an invite for this booking.");
  }
  const { venue } = await getVenueByIdOrSlug(booking.venueId);
  if (!venue) throw new GameError("That arena isn't on PlayPort any more.");
  const id = crypto.randomUUID();
  const game: Game = {
    id,
    chat_id: `chat-${id}`,
    chat_name,
    host_id: user.userId,
    venue: { id: venue.id, slug: venue.slug, name: venue.name, locality: venue.locality, primary_image_url: venue.primary_image_url },
    sport: input.sport,
    start_at: booking.start_at,
    hours: hoursOf(booking),
    spots: input.spots,
    total_cost: booking.paid,
    note: input.note,
    status: "OPEN",
    booking_id: booking.id,
    players: [await localPlayer(user)],
  };
  saveLocalGame({ ...game, messages: [noteFor(game, `${user.fullName} created the game`)] });
  return id;
}

async function localPlayer(user: AuthenticatedContext): Promise<GamePlayer> {
  const account = await findLocalPortalAccountAsync(user.userId);
  return { id: user.userId, name: user.fullName, username: account?.username ?? null, avatar_url: account?.avatarUrl ?? null };
}

export async function joinGame(user: AuthenticatedContext, gameId: string): Promise<void> {
  if (isSupabaseConfigured()) return void (await callDatabase("join_game", { p_game_id: gameId }));
  const me = await localPlayer(user);
  const game = findLocal(gameId);
  if (game.players.some((p) => p.id === user.userId)) return;
  const reason = whyCantJoin(game, user.userId);
  if (reason) throw new GameError(reason);
  saveLocalGame({ ...game, players: [...game.players, me], messages: [...game.messages, noteFor(game, `${user.fullName} joined`)] });
}

export async function leaveGame(user: AuthenticatedContext, gameId: string): Promise<void> {
  if (isSupabaseConfigured()) return void (await callDatabase("leave_game", { p_game_id: gameId }));
  const game = findLocal(gameId);
  const reason = whyCantLeave(game, user.userId);
  if (reason) throw new GameError(reason);
  saveLocalGame({
    ...game,
    players: game.players.filter((p) => p.id !== user.userId),
    messages: [...game.messages, noteFor(game, `${user.fullName} left`)],
  });
}

export async function cancelGame(user: AuthenticatedContext, gameId: string): Promise<void> {
  if (isSupabaseConfigured()) return void (await callDatabase("cancel_game", { p_game_id: gameId }));
  const game = findLocal(gameId);
  if (game.host_id !== user.userId) throw new GameError("Only the host can cancel this game.");
  if (new Date(game.start_at).getTime() <= Date.now()) throw new GameError("This game has already started.");
  if (game.status === "CANCELLED") return;
  saveLocalGame({ ...game, status: "CANCELLED", messages: [...game.messages, noteFor(game, `${user.fullName} cancelled the game`)] });
}

export async function renameGameChat(user: AuthenticatedContext, gameId: string, name: string): Promise<void> {
  if (isSupabaseConfigured()) return void (await callDatabase("rename_game_chat", { p_game_id: gameId, p_name: name }));
  const game = findLocal(gameId);
  if (!game.players.some((p) => p.id === user.userId)) throw new GameError("Only players in this game can rename the chat.");
  saveLocalGame({ ...game, chat_name: name, messages: [...game.messages, noteFor(game, `${user.fullName} named the chat "${name}"`)] });
}
