"use client";

import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "@/platform/categories";
import type { CategoryId, GameResult } from "@/platform/types";
import s from "./StrengthRadar.module.css";

const cat = new Map(LIVE_GAMES.map((g) => [g.id, g.category]));

/** 0..100 per category: the average round quality of your last 30 runs there (accuracy and speed). */
export function strengths(results: readonly GameResult[]): Map<CategoryId, { value: number; runs: number }> {
  const by = new Map<CategoryId, GameResult[]>();
  for (const r of results) {
    const c = cat.get(r.gameId);
    if (!c || !r.rounds.length) continue;
    (by.get(c) ?? by.set(c, []).get(c)!).push(r);
  }
  const out = new Map<CategoryId, { value: number; runs: number }>();
  for (const [c, rs] of by) {
    const last = rs.slice(-30);
    const q = last.reduce((a, r) => a + r.rounds.reduce((x, k) => x + k.quality, 0) / r.rounds.length, 0) / last.length;
    out.set(c, { value: Math.round(q * 100), runs: rs.length });
  }
  return out;
}

/** A spider chart of your strengths across all categories. */
export function StrengthRadar({ results }: { results: readonly GameResult[] }) {
  const st = strengths(results);
  const cats = CATEGORIES;
  const N = cats.length;
  const R = 112;
  const C = 160;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
  };
  const poly = cats.map((c, i) => pt(i, (R * (st.get(c.id)?.value ?? 0)) / 100).join(",")).join(" ");
  const ranked = [...st.entries()].filter(([, v]) => v.runs >= 2).sort((a, b) => b[1].value - a[1].value);
  const label = (id: CategoryId) => cats.find((c) => c.id === id)!.label;

  return (
    <div className={s.wrap} data-testid="strengths">
      <svg viewBox="0 0 320 320" className={s.chart} role="img" aria-label={`Strengths: ${ranked.map(([c, v]) => `${label(c)} ${v.value}`).join(", ") || "play a few games to see them"}`}>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <polygon key={k} points={cats.map((_, i) => pt(i, R * k).join(",")).join(" ")} className={s.ring} />
        ))}
        {cats.map((c, i) => {
          const [x, y] = pt(i, R);
          return <line key={c.id} x1={C} y1={C} x2={x} y2={y} className={s.spoke} />;
        })}
        <polygon points={poly} className={s.shape} />
        {cats.map((c, i) => {
          const v = st.get(c.id)?.value ?? 0;
          const [x, y] = pt(i, (R * v) / 100);
          return v > 0 ? <circle key={c.id} cx={x} cy={y} r="3.2" className={s.dot} style={{ fill: `var(--cat-${c.id})` }} /> : null;
        })}
        {cats.map((c, i) => {
          const [x, y] = pt(i, R + 22);
          return (
            <text key={c.id} x={x} y={y} className={s.label} data-off={!st.has(c.id) || undefined} textAnchor={x < C - 8 ? "end" : x > C + 8 ? "start" : "middle"} dominantBaseline="middle">
              {c.label.split(" ")[0]}
            </text>
          );
        })}
      </svg>
      <div className={s.side}>
        {ranked.length >= 2 ? (
          <>
            <div className={s.row}>
              <span className="eyebrow">Strongest</span>
              <b>
                {label(ranked[0]![0])} <span className="num">{ranked[0]![1].value}</span>
              </b>
            </div>
            <div className={s.row}>
              <span className="eyebrow">Most room to grow</span>
              <b>
                {label(ranked[ranked.length - 1]![0])} <span className="num">{ranked[ranked.length - 1]![1].value}</span>
              </b>
            </div>
            <p className={s.note}>Each score is the average accuracy and speed of your last 30 runs in that category, 0 to 100. Grey categories aren&apos;t played yet.</p>
          </>
        ) : (
          <p className={s.note}>Play a couple of games in two or more categories and your strengths will show here.</p>
        )}
      </div>
    </div>
  );
}
