"use client";

import { useEffect, useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { ObsFooter, obsStyles as o } from "@/games/kit/observation-rounds-ui";
import { BOTTOM, createKnots, ROUNDS, slotX, strandPath, TOP, VIEW_H, VIEW_W } from "./logic";
import s from "./Tangle.module.css";

export function TangleGame({ seed, onFinish }: GameViewProps) {
  const knots = useMemo(() => createKnots(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => knots[i]!.timeMs, revealMs: 1700, missRevealMs: 2600, onFinish });
  const knot = knots[flow.index]!;
  const paths = useMemo(() => Array.from({ length: knot.strands }, (_, i) => strandPath(knot, i)), [knot]);
  const reveal = flow.phase === "reveal";
  const last = flow.last;

  const pick = (slot: number) => flow.answer(slot === knot.answer, slot);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= knot.strands) pick(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className={o.game} data-testid="tangle" data-phase={flow.phase} data-round={flow.index} data-answer={knot.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Followed it" : last?.pick === -1 ? "Out of time" : "Lost the thread") : "Where does it come out?"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: knot.timeMs }}
      />
      <ComboMeter streak={flow.streak} multiplier={flow.multiplier} />
      <div className={s.stage} data-reveal={reveal || undefined}>
        <svg key={flow.index} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={s.svg} aria-hidden>
          <defs>
            <linearGradient id="tangle-thread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={VIEW_H}>
              <stop offset="0" stopColor="#e9e5ff" />
              <stop offset="1" stopColor="#a99cf0" />
            </linearGradient>
          </defs>
          {/* layer guides */}
          <line x1="4" x2="96" y1={TOP - 6} y2={TOP - 6} className={s.rail} />
          <line x1="4" x2="96" y1={BOTTOM + 4} y2={BOTTOM + 4} className={s.rail} />
          {knot.order.map((st) => (
            <g key={st} className={s.thread} data-start={st === knot.start || undefined}>
              <path d={paths[st]} className={s.gap} />
              <path d={paths[st]} className={s.line} />
            </g>
          ))}
          {reveal && <path d={paths[knot.start]} className={s.trace} pathLength={1} />}
          {Array.from({ length: knot.strands }, (_, st) => (
            <circle key={st} cx={slotX(st, knot.strands)} cy={TOP - 6} r={st === knot.start ? 3.4 : 1.6} className={st === knot.start ? s.gem : s.pin} />
          ))}
          {!reveal && <circle cx={slotX(knot.start, knot.strands)} cy={TOP - 6} r={5} className={s.halo} />}
        </svg>
      </div>
      <div className={s.ends}>
        {Array.from({ length: knot.strands }, (_, slot) => {
          const state = reveal ? (slot === knot.answer ? "answer" : slot === last?.pick ? "picked" : "dim") : undefined;
          return (
            <button
              key={`${flow.index}-${slot}`}
              type="button"
              className={s.end}
              style={{ left: `${slotX(slot, knot.strands)}%` }}
              data-state={state}
              data-testid="tangle-end"
              data-slot={slot}
              disabled={reveal}
              onClick={() => pick(slot)}
              aria-label={`Exit ${slot + 1}`}
            >
              <span className="num">{slot + 1}</span>
              {state === "answer" && last?.correct && <Spark tone="good" sparks={12} spread={46} />}
            </button>
          );
        })}
      </div>
      <ObsFooter last={last} hint="Eyes only · tap the exit, or press 1–9" />
    </div>
  );
}
