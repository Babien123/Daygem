"use client";

import { useEffect, useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { ObsFooter, obsStyles as o } from "@/games/kit/observation-rounds-ui";
import { Gadget } from "./Gadget";
import { CHANGE_TEXT, createPuzzles, ROUNDS } from "./logic";
import s from "./Shadow.module.css";

export function ShadowGame({ seed, onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => puzzles[i]!.timeMs, revealMs: 1700, missRevealMs: 3000, onFinish });
  const pz = puzzles[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;
  // One shared frame for the gadget and its shadows, fitted to all of them, so they fill their cards.
  const box = useMemo(() => {
    const all = [pz.gadget, ...pz.options.map((op) => op.parts)].flat();
    const x0 = Math.min(...all.map((p) => p.x - p.w / 2));
    const x1 = Math.max(...all.map((p) => p.x + p.w / 2));
    const y0 = Math.min(...all.map((p) => p.y - p.h / 2));
    const y1 = Math.max(...all.map((p) => p.y + p.h / 2));
    const side = Math.max(x1 - x0, y1 - y0) + 10;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const r = (v: number) => Math.round(v * 10) / 10;
    return { vb: `${r(cx - side / 2)} ${r(cy - side / 2)} ${r(side)} ${r(side)}`, cx: r(cx), floor: r(y1 + 2.5), w: r((x1 - x0) * 0.45), side };
  }, [pz]);
  const pick = (i: number) => flow.answer(i === pz.answer, i);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) pick(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className={o.game} data-testid="shadow" data-phase={flow.phase} data-round={flow.index} data-answer={pz.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Perfect match" : last?.pick === -1 ? "Out of time" : "Not quite") : "Which shadow is it?"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: pz.timeMs }}
      />
      <ComboMeter streak={flow.streak} multiplier={flow.multiplier} />
      <div className={s.layout}>
        <div className={s.object} key={`g${flow.index}`}>
          <svg viewBox={box.vb} className={s.svg} aria-hidden>
            <defs>
              <linearGradient id="shadow-sheen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
                <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <ellipse cx={box.cx} cy={box.floor} rx={box.w} ry={box.side * 0.025} className={s.floor} />
            <Gadget parts={pz.gadget} />
          </svg>
        </div>
        <div className={s.options}>
          {pz.options.map((op, i) => {
            const state = reveal ? (i === pz.answer ? "answer" : i === last?.pick ? "picked" : "dim") : undefined;
            return (
              <button
                key={`${flow.index}-${i}`}
                type="button"
                className={s.option}
                data-state={state}
                data-testid="shadow-option"
                data-i={i}
                disabled={reveal}
                onClick={() => pick(i)}
                aria-label={`Shadow ${i + 1}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <svg viewBox={box.vb} className={s.svg} aria-hidden>
                  <Gadget parts={op.parts} shadow="#09090d" />
                </svg>
                <span className={`${s.key} num`} aria-hidden>
                  {i + 1}
                </span>
                {reveal && op.change && <span className={s.why}>{CHANGE_TEXT[op.change]}</span>}
                {state === "answer" && last?.correct && <Spark tone="good" sparks={12} spread={50} />}
              </button>
            );
          })}
        </div>
      </div>
      <ObsFooter last={last} hint="Tap the true shadow · the rest each have one part off" missText="+0 · that shadow has a part off" />
    </div>
  );
}
