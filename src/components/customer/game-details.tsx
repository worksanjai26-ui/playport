"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, MapPin, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlayerPhoto } from "@/components/customer/game-card";
import { formatINR } from "@/lib/utils";
import { gameDate, gameTime, placeWord, shareOf, spotsLeft } from "@/lib/games";
import { sendGameAction } from "@/lib/games-api";
import type { Game } from "@/types";

/** Everything about one game, with Join (or Open chat, Leave, Cancel) at the bottom. */
export function GameDetails({
  game,
  userId,
  onChanged,
  pinActions = false,
}: {
  game: Game;
  userId: string;
  /** The fresh games after leaving or cancelling. */
  onChanged: (games: Game[]) => void;
  /** Phones: keep the buttons at the bottom of the screen. (On laptops they stay at the bottom of the panel.) */
  pinActions?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Worked out when the page opens; the server checks again on every tap.
  const [started] = useState(() => new Date(game.start_at).getTime() <= Date.now());

  const host = game.players.find((p) => p.id === game.host_id);
  const isHost = game.host_id === userId;
  const joined = game.players.some((p) => p.id === userId);
  const cancelled = game.status === "CANCELLED";
  const left = spotsLeft(game);
  const share = formatINR(shareOf(game));
  const end = new Date(new Date(game.start_at).getTime() + game.hours * 3_600_000).toISOString();
  const chatHref = `/messages?chat=${encodeURIComponent(game.chat_id)}`;

  async function run(action: "JOIN" | "LEAVE" | "CANCEL") {
    setBusy(true);
    setError(null);
    const result = await sendGameAction({ action, gameId: game.id });
    if ("error" in result) {
      setError(result.error);
      setBusy(false);
      return;
    }
    // Other pages may have kept the old player list for a moment.
    router.refresh();
    // Joining opens the group chat.
    if (action === "JOIN") return router.push(chatHref);
    setBusy(false);
    setAsking(false);
    onChanged(result.games);
  }

  const rows: [string, string][] = [
    ["When", `${gameDate(game.start_at)}, ${gameTime(game.start_at)} to ${gameTime(end)}`],
    ["Players", `${game.players.length}/${game.spots}`],
    ["Price per person", share],
    ["Slot", "Booked and paid"],
  ];

  const leaveWord = isHost ? "Cancel game" : "Leave game";

  return (
    <article>
      <Link href={`/venues/${game.venue.slug}`} className="group block">
        <span className="relative block aspect-[2/1] overflow-hidden rounded-2xl bg-zinc-200">
          <Image src={game.venue.primary_image_url} alt="" fill sizes="(max-width: 640px) 94vw, 480px" className="object-cover" />
        </span>
        <span className="mt-4 flex items-center gap-1">
          <h2 className="min-w-0 text-xl font-bold text-black [overflow-wrap:anywhere]">{game.venue.name}</h2>
          <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden />
        </span>
      </Link>
      <p className="mt-0.5 text-sm text-zinc-600">
        {game.sport} in {game.venue.locality}
      </p>

      <dl className="mt-4 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-3 text-sm">
            <dt className="shrink-0 text-zinc-600">{label}</dt>
            <dd className="text-right font-semibold text-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[13px] text-zinc-600">
        {isHost
          ? `You paid the arena. Each player pays you ${share} directly.`
          : `${host?.name ?? "The host"} paid the arena. You pay them ${share} directly.`}{" "}
        That&apos;s {formatINR(game.total_cost)} split between {game.spots}.
      </p>

      <Link
        href={`/venues/${game.venue.slug}`}
        className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-zinc-200/70 px-5 text-sm font-semibold text-black hover:bg-zinc-200"
      >
        <MapPin className="h-4 w-4" aria-hidden /> View {placeWord(game.sport)}
      </Link>

      {game.note && <p className="mt-4 text-[15px] text-black [overflow-wrap:anywhere]">{game.note}</p>}

      <h3 className="mt-6 text-sm font-bold text-black">Players</h3>
      <ul className="inset-list mt-2 border border-black/10" style={{ "--inset": "68px" } as React.CSSProperties}>
        {game.players.map((p) => {
          const row = (
            <>
              <PlayerPhoto player={p} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-black">{p.id === userId ? "You" : p.name}</span>
              {p.id === game.host_id && <span className="shrink-0 text-xs text-zinc-600">Host</span>}
            </>
          );
          const rowClass = "flex min-h-14 items-center gap-3 px-4 py-2";
          return (
            <li key={p.id}>
              {p.username && p.id !== userId ? (
                <Link href={`/community/users/${encodeURIComponent(p.username)}`} className={`${rowClass} hover:bg-zinc-50`}>
                  {row}
                </Link>
              ) : (
                <span className={rowClass}>{row}</span>
              )}
            </li>
          );
        })}
        {left > 0 && !cancelled && !started && (
          <li className="flex min-h-14 items-center gap-3 px-4 py-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dashed border-zinc-400 text-zinc-500">
              <UserRound className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-sm text-zinc-600">{left === 1 ? "1 place open" : `${left} places open`}</span>
          </li>
        )}
      </ul>

      {isHost && !cancelled && !started && left > 0 && (
        <p className="mt-3 text-[13px] text-zinc-600">
          {left === 1 ? "1 place is" : `${left} places are`} still open. If nobody else joins, you can still play. Your slot is booked.
        </p>
      )}

      {pinActions && <div className="h-32 lg:hidden" aria-hidden />}
      <div
        className={
          pinActions
            ? "fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mt-5 lg:border-0 lg:bg-transparent lg:p-0"
            : "sticky -bottom-px z-10 mt-4 bg-background pt-3 pb-2"
        }
      >
        <div className="mx-auto max-w-lg space-y-2">
          {error && (
            <p role="alert" className="text-center text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          {asking ? (
            <>
              <p className="text-center text-sm text-black">
                {isHost ? "Cancel this game? Everyone in the chat will be told. Your arena booking stays." : "Leave this game? Your place opens up for someone else."}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="lg" className="px-3" onClick={() => setAsking(false)} disabled={busy}>
                  {isHost ? "Keep game" : "Stay in game"}
                </Button>
                <Button variant="destructive" size="lg" className="px-3" onClick={() => run(isHost ? "CANCEL" : "LEAVE")} loading={busy}>
                  {leaveWord}
                </Button>
              </div>
            </>
          ) : joined ? (
            <>
              {cancelled && <p className="text-center text-sm font-medium text-red-700">This game is cancelled.</p>}
              <Button size="lg" className="w-full" onClick={() => router.push(chatHref)}>
                Open group chat
              </Button>
              {!cancelled && !started && (
                <Button variant="ghost" className="w-full px-3 text-red-700 hover:text-red-700" onClick={() => setAsking(true)}>
                  {leaveWord}
                </Button>
              )}
            </>
          ) : (
            <Button size="lg" className="w-full" onClick={() => run("JOIN")} loading={busy} disabled={cancelled || started || left === 0}>
              {cancelled ? "Game cancelled" : started ? "Game started" : left === 0 ? "Game is full" : "Join game"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
