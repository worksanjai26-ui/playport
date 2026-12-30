"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { gameDate, gameTime, shareOf, spotsLeft } from "@/lib/games";
import type { Game, GamePlayer } from "@/types";

export function PlayerPhoto({ player, className = "h-10 w-10" }: { player: GamePlayer; className?: string }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-sm font-bold text-zinc-700 ${className}`}>
      {player.avatar_url ? <Image src={player.avatar_url} alt="" fill sizes="40px" className="object-cover" /> : player.name.charAt(0).toUpperCase()}
    </span>
  );
}

/**
 * One open game. Phones go to the game's own page. Laptops keep the list where it is and
 * `onPick` shows the game on the right.
 */
export function GameCard({ game, picked = false, onPick }: { game: Game; picked?: boolean; onPick?: () => void }) {
  const host = game.players.find((p) => p.id === game.host_id);
  const left = spotsLeft(game);
  return (
    <Link
      href={`/community/games/${game.id}`}
      onClick={(e) => {
        if (!onPick || e.metaKey || e.ctrlKey || e.shiftKey || !window.matchMedia("(min-width: 1024px)").matches) return;
        e.preventDefault();
        onPick();
      }}
      aria-current={picked ? "true" : undefined}
      className={`game-card block rounded-2xl border bg-white p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        picked ? "border-black/10 lg:border-brand lg:bg-brand-tint" : "border-black/10"
      }`}
    >
      <span className="flex items-center gap-2.5">
        {host && <PlayerPhoto player={host} className="h-9 w-9" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-black">{host?.name ?? "Player"}</span>
          <span className="block text-xs text-zinc-600">Host</span>
        </span>
        {game.status === "CANCELLED" ? (
          <span className="shrink-0 text-xs font-semibold text-red-700">Cancelled</span>
        ) : (
          <span className="shrink-0 text-xs font-semibold text-zinc-600">{left === 0 ? "Full" : left === 1 ? "1 place left" : `${left} places left`}</span>
        )}
      </span>

      <span className="mt-3 flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-lg font-bold text-black">{game.sport}</span>
        <span className="shrink-0 text-sm text-zinc-600">
          <span className="text-base font-bold text-black tabular-nums">{formatINR(shareOf(game))}</span> each
        </span>
      </span>
      <span className="mt-2 flex flex-col gap-1.5 text-sm text-zinc-700">
        <span className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
          <span className="truncate">{game.venue.name}</span>
        </span>
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
          {gameDate(game.start_at)}, {gameTime(game.start_at)}
        </span>
        <span className="flex items-center gap-2 tabular-nums">
          <Users className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
          {game.players.length}/{game.spots} players
        </span>
      </span>
    </Link>
  );
}
