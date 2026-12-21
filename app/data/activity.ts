import type { GameColor } from "./games";

export type RecentScore = {
  player: string;
  gameTitle: string;
  score: number;
  ago: string;
  color: GameColor;
};

export type TopPlayer = {
  rank: number;
  player: string;
  score: number;
};

const RECENT_SCORES: RecentScore[] = [
  { player: "NEONFOX", gameTitle: "Caída", score: 184220, ago: "hace 2 min", color: "magenta" },
  { player: "PX_KAI", gameTitle: "Glotón", score: 96400, ago: "hace 5 min", color: "yellow" },
  { player: "Z3R0COOL", gameTitle: "Invasores", score: 54190, ago: "hace 8 min", color: "green" },
  { player: "VAULT_07", gameTitle: "Rocas", score: 41200, ago: "hace 12 min", color: "cyan" },
  { player: "GLITCHA", gameTitle: "Bloque Buster", score: 28450, ago: "hace 18 min", color: "cyan" },
  { player: "ARKADYA", gameTitle: "Serpentina", score: 7820, ago: "hace 24 min", color: "green" },
  { player: "CYBER_LU", gameTitle: "Ranaria", score: 18900, ago: "hace 31 min", color: "yellow" },
];

const TOP_PLAYERS: TopPlayer[] = [
  { rank: 1, player: "NEONFOX", score: 312840 },
  { rank: 2, player: "PX_KAI", score: 248110 },
  { rank: 3, player: "M00NRYU", score: 196720 },
  { rank: 4, player: "VAULT_07", score: 154300 },
  { rank: 5, player: "GLITCHA", score: 138900 },
];

export async function getRecentScores(): Promise<RecentScore[]> {
  "use cache";
  return RECENT_SCORES;
}

export async function getTopPlayers(): Promise<TopPlayer[]> {
  "use cache";
  return TOP_PLAYERS;
}
