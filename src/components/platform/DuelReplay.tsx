"use client";

import { useEffect, useState } from "react";
import { fmt } from "@/platform/share";
import { duelStory, fmtClock, syntheticTimeline, type Timeline, valueAt } from "@/platform/timeline";
import s from "./DuelReplay.module.css";

const W = 560;
const H = 180;
const PAD = { l: 8, r: 8, t: 14, b: 22 };

/**
 * After a ghost duel: both runs drawn over time, so you can see exactly where you won or lost it.
 * The lines draw themselves in, then the key moments are written underneath.
 */
export function DuelReplay({ you, ghost, ghostName, durationMs }: { you?: Timeline; ghost?: Timeline; ghostName: string; durationMs: number; ghostScore: number; yourScore: number }) {
  const [t, setT] = useState(0);
  const yourTl = you && you.length > 1 ? you : null;
  const ghostTl = ghost && ghost.length > 1 ? ghost : null;
  const end = Math.max(durationMs, ghostTl?.[ghostTl.length - 1]?.[0] ?? 0, yourTl?.[yourTl.length - 1]?.[0] ?? 0, 1);

  // Animate the replay over ~2.4 s.
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 2400);
      setT(k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!yourTl || !ghostTl) return null;
  const max = Math.max(1, yourTl[yourTl.length - 1]![1], ghostTl[ghostTl.length - 1]![1]);
  const x = (ms: number) => PAD.l + (Math.min(ms, end) / end) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / max) * (H - PAD.t - PAD.b);
  const path = (tl: Timeline) => {
    let d = `M${x(0)},${y(0)}`;
    let last = 0;
    for (const [pt, pv] of tl) {
      d += ` H${x(pt).toFixed(1)} V${y(pv).toFixed(1)}`;
      last = pt;
    }
    if (last < end) d += ` H${x(end).toFixed(1)}`;
    return d;
  };
  const story = duelStory(yourTl, ghostTl);
  const cut = x(end * t);
  const finalSwap = story.swaps[story.swaps.length - 1];
  const lines: string[] = [];
  if (story.worstGap) lines.push(`Furthest behind: ${fmt(story.worstGap.by)} at ${fmtClock(story.worstGap.t)}.`);
  if (story.bestLead) lines.push(`Biggest lead: ${fmt(story.bestLead.by)} at ${fmtClock(story.bestLead.t)}.`);
  if (finalSwap) lines.push(finalSwap.to === "you" ? `You took the lead for good at ${fmtClock(finalSwap.t)}.` : `${ghostName} pulled ahead for good at ${fmtClock(finalSwap.t)}.`);
  if (story.swaps.length > 2) lines.push(`The lead changed ${story.swaps.length - 1} times.`);

  return (
    <section className={s.wrap} data-testid="duel-replay" aria-label="Duel replay">
      <div className={s.head}>
        <span className="eyebrow">Replay</span>
        <span className={s.legend}>
          <i className={s.kYou} /> You <i className={s.kGhost} /> {ghostName}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.chart} role="img" aria-label={`Score over time. ${lines.join(" ")}`}>
        <defs>
          <clipPath id="duel-cut">
            <rect x="0" y="0" width={cut} height={H} />
          </clipPath>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <line key={k} x1={PAD.l} x2={W - PAD.r} y1={y(max * k)} y2={y(max * k)} className={s.grid} />
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className={s.axis} />
        <g clipPath="url(#duel-cut)">
          <path d={path(ghostTl)} className={s.ghost} />
          <path d={path(yourTl)} className={s.you} />
          {story.swaps.map((sw, i) => (
            <circle key={i} cx={x(sw.t)} cy={y(valueAt(yourTl, sw.t))} r="4" className={sw.to === "you" ? s.dotYou : s.dotGhost} />
          ))}
        </g>
        <text x={PAD.l} y={H - 6} className={s.tick}>
          0:00
        </text>
        <text x={W - PAD.r} y={H - 6} className={s.tick} textAnchor="end">
          {fmtClock(end)}
        </text>
      </svg>
      {lines.length > 0 && (
        <ul className={s.story}>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Your run as a timeline, or a straight-ish stand-in when the game didn't report a live score. */
export const ownTimeline = (tl: Timeline | undefined, score: number, durationMs: number, key: string) => (tl && tl.length > 2 ? tl : syntheticTimeline(`self:${key}`, score, durationMs));
