import { GamePage } from "@/components/customer/game-page";
import { getGames } from "@/services/game.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Game" };

export default async function GameRoute({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { realUserId }] = await Promise.all([params, getViewer()]);
  const game = (await getGames(realUserId)).find((g) => g.id === id) ?? null;
  return <GamePage key={id} initialGame={game} userId={realUserId ?? ""} />;
}
