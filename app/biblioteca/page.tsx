import { getCategories, getGames } from "@/app/data/games";
import { Library } from "@/app/_components/library";

export default async function BibliotecaPage() {
  const [games, categories] = await Promise.all([getGames(), getCategories()]);
  return <Library games={games} categories={categories} />;
}
