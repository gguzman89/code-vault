import Link from "next/link";
import type { RecentScore, TopPlayer } from "@/app/data/activity";

const topClass = (i: number) => (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "");

export function Activity({ scores, top }: { scores: RecentScore[]; top: TopPlayer[] }) {
  return (
    <div className="activity-grid">
      <div className="activity-card">
        <div className="ac-head">
          <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
        </div>
        <div className="ticker">
          {scores.map((r, i) => (
            <div key={`${r.player}-${r.ago}`} className="tick-row" style={{ animationDelay: `${i * 60}ms` }}>
              <span className={`tk-p neon-${r.color}`}>{r.player}</span>
              <span className="tk-mid">▸ {r.gameTitle}</span>
              <span className="tk-s">+{r.score.toLocaleString("es-ES")}</span>
              <span className="tk-t">{r.ago}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="activity-card">
        <div className="ac-head">
          <div className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</div>
          <Link href="/salon" className="lb-link">
            VER SALÓN →
          </Link>
        </div>
        <div className="top-list">
          {top.map((r, i) => (
            <div key={r.rank} className={"top-row" + topClass(i)}>
              <span className="tp-rk">#{String(r.rank).padStart(2, "0")}</span>
              <span className="tp-bar">
                <span className="tp-fill" style={{ width: `${100 - i * 16}%` }}></span>
              </span>
              <span className="tp-p">{r.player}</span>
              <span className="tp-s">{r.score.toLocaleString("es-ES")}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
