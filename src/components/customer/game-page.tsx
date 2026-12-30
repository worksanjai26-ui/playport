"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { GameDetails } from "@/components/customer/game-details";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type { Game } from "@/types";

/** A game on its own page: what phones open from a card, and where game chats link to. */
export function GamePage({ initialGame, userId }: { initialGame: Game | null; userId: string }) {
  const router = useRouter();
  const [game, setGame] = useState(initialGame);
  useHideBottomNav(game !== null);

  return (
    <div className="mx-auto w-full max-w-lg px-4 pt-2 pb-6 lg:pt-5">
      <h1 className="sr-only">Game</h1>
      {game ? (
        <GameDetails
          game={game}
          userId={userId}
          pinActions
          onChanged={(games) => {
            setGame(games.find((g) => g.id === game.id) ?? null);
            router.refresh();
          }}
        />
      ) : (
        <EmptyState
          icon={Users}
          title="This game isn't open"
          body="It has finished, or the host cancelled it."
          action={{ label: "See open games", href: "/community" }}
        />
      )}
    </div>
  );
}
