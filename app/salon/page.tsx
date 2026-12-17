import { HallOfFame } from "@/app/_components/hall-of-fame";
import { getGames } from "@/app/data/games";
import { getScores } from "@/app/data/scores";

export default async function HallOfFamePage() {
  const games = await getGames();
  const boards = await Promise.all(games.map((game) => getScores(game.id, 12, "salon")));
  const scoresByGame = Object.fromEntries(games.map((game, i) => [game.id, boards[i]]));

  return (
    <HallOfFame
      games={games.map(({ id, title }) => ({ id, title }))}
      scoresByGame={scoresByGame}
    />
  );
}
