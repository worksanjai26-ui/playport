"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { GameCard } from "@/components/customer/game-card";
import { GameDetails } from "@/components/customer/game-details";
import { InviteButton } from "@/components/customer/invite-players";
import type { InviteBooking } from "@/lib/invites";
import type { Game } from "@/types";

/**
 * Community's first tab: games you can join. On laptops the right side stays as it is while the
 * list scrolls; it changes only when a card is clicked, and shows your own games until then.
 */
export function GamesTab({
  initialGames,
  bookings,
  userId,
}: {
  initialGames: Game[];
  /** Your paid bookings that can have an invite. */
  bookings: InviteBooking[];
  userId: string;
}) {
  const router = useRouter();
  const [games, setGames] = useState(initialGames);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const mine = games.filter((g) => g.players.some((p) => p.id === userId));
  const open = games.filter((g) => !mine.includes(g));
  const picked = games.find((g) => g.id === pickedId) ?? null;
  const free = bookings.filter((b) => !mine.some((g) => g.booking_id === b.id && g.status === "OPEN"));
  const inviteButton = (className = "") => (
    <InviteButton
      bookings={free}
      variant="default"
      className={className}
      onPosted={(gameId, fresh) => {
        setGames(fresh);
        if (window.matchMedia("(min-width: 1024px)").matches) setPickedId(gameId);
        else router.push(`/community/games/${gameId}`);
      }}
    />
  );
  const card = (g: Game) => (
    <li key={g.id}>
      <GameCard game={g} picked={g.id === pickedId} onPick={() => setPickedId(g.id)} />
    </li>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
      <div className="space-y-10">
        {/* Laptops show these on the right instead. */}
        {mine.length > 0 && (
          <section aria-labelledby="my-games" className="lg:hidden">
            <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
              <h2 id="my-games" className="text-lg font-bold text-black">
                Your games
              </h2>
              {inviteButton()}
            </div>
            <ul className="space-y-3">{mine.map(card)}</ul>
          </section>
        )}
        <section aria-labelledby="open-games">
          <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
            <h2 id="open-games" className="text-lg font-bold text-black">
              Open games
            </h2>
            {/* Phones already show it beside "Your games". */}
            {inviteButton(mine.length > 0 ? "max-lg:hidden" : "")}
          </div>
          {open.length > 0 ? (
            <ul className="space-y-3">{open.map(card)}</ul>
          ) : (
            <EmptyState icon={Users} title="No open games right now" body="Book an arena, then invite players to it." />
          )}
        </section>
      </div>

      <aside
        aria-label={picked ? "Game details" : "Your games"}
        className="no-scrollbar sticky top-[calc(var(--header-h,56px)+1rem)] -mx-1 hidden max-h-[calc(100dvh-var(--header-h,56px)-2rem)] overflow-y-auto overscroll-contain px-1 lg:block"
      >
        {picked ? (
          <>
            <button
              type="button"
              onClick={() => setPickedId(null)}
              className="mb-2 -ml-1 inline-flex h-11 items-center gap-1 rounded-full pr-3 text-sm font-semibold text-zinc-700 hover:text-black cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden /> Your games
            </button>
            <GameDetails key={picked.id} game={picked} userId={userId} onChanged={setGames} />
          </>
        ) : (
          <>
            <h2 className="mb-3 flex min-h-11 items-center text-lg font-bold text-black">Your games</h2>
            {mine.length > 0 ? (
              <ul className="space-y-3 pb-1">{mine.map(card)}</ul>
            ) : (
              <p className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
                You haven&apos;t joined a game yet. Pick one from the list to see its details here.
              </p>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
