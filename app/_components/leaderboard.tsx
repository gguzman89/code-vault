import type { ScoreRow } from "@/app/data/scores";

const TOP_CLASSES = [" top1", " top2", " top3"];

export function Leaderboard({ scores }: { scores: ScoreRow[] }) {
  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {scores.map((row, i) => (
        <div key={row.name} className={"lb-row" + (TOP_CLASSES[i] ?? "")}>
          <div className="rk">#{String(row.rank).padStart(2, "0")}</div>
          <div className="pl">
            {row.name}
            <div style={{ fontSize: 10, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>
              {row.date}
            </div>
          </div>
          <div className="sc">{row.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </div>
  );
}
