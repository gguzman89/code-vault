import { getCategories, getGames } from "@/app/data/games";
import { Library } from "./_components/library";

export default async function Home() {
  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  return <Library games={games} categories={categories} />;
}
