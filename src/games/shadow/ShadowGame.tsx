"use client";

import { type CSSProperties, useEffect, useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { Beside, ObsResult } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import k from "@/games/kit/Stage.module.css";
import { Bricks, Gadget, Shade } from "./Gadget";
import { CHANGE_TEXT, createPuzzles, ROUNDS } from "./logic";
import s from "./Shadow.module.css";

export function ShadowGame({ seed, onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => puzzles[i]!.timeMs, revealMs: 1700, missRevealMs: 3000, onFinish });
  const pz = puzzles[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;
  // One shared frame for the gadget and its shadows, fitted to all of them, so they fill their walls.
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
    return { vb: `${r(cx - side / 2)} ${r(cy - side / 2)} ${r(side)} ${r(side)}`, shelf: r(Math.max(...pz.gadget.map((p) => p.y + p.h / 2))) };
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
    <div className={s.game} data-testid="shadow" data-phase={flow.phase} data-round={flow.index} data-answer={pz.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Perfect match" : last?.pick === -1 ? "Out of time" : "Not quite") : "Which shadow is it?"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: pz.timeMs }}
      />
      <div className={s.play}>
        <div className={s.object}>
          <Bricks />
          <svg viewBox={box.vb} className={s.art} key={`g${flow.index}`} aria-hidden>
            <path d="M-70 -120 H-28 L98 220 H22 Z M-8 -120 H6 L132 220 H106 Z" className={s.beam} />
            <g className={s.shelf}>
              <rect x="-600" y={box.shelf} width="1300" height="5" />
              <rect x="-600" y={box.shelf + 5} width="1300" height="400" />
            </g>
            <g className={s.toy}>
              <Gadget parts={pz.gadget} mood={!reveal ? "calm" : last?.correct ? "happy" : "sad"} />
            </g>
          </svg>
        </div>
        <div className={s.options}>
          <div className={s.walls}>
            {pz.options.map((op, i) => {
              const state = reveal ? (i === pz.answer ? "answer" : i === last?.pick ? "picked" : "dim") : undefined;
              const off = reveal && op.change;
              return (
                <button
                  key={`${flow.index}-${i}`}
                  type="button"
                  className={s.wall}
                  data-state={state}
                  data-testid="shadow-option"
                  data-i={i}
                  disabled={reveal}
                  onClick={() => pick(i)}
                  aria-label={`Shadow ${i + 1}`}
                  style={{ "--d": `${i * 60}ms` } as CSSProperties}
                >
                  <Bricks />
                  <svg viewBox={box.vb} className={s.art} aria-hidden>
                    <Shade parts={op.parts} changed={off && op.change !== "drop" ? op.parts[op.part] : undefined} was={off ? pz.gadget[op.part] : undefined} />
                  </svg>
                  <span className={`${k.keycap} ${s.key}`} aria-hidden>
                    {i + 1}
                  </span>
                  {off && <span className={s.why}>{CHANGE_TEXT[op.change!]}</span>}
                  {state === "answer" && last?.correct && <Spark tone="great" sparks={14} spread={90} />}
                </button>
              );
            })}
          </div>
        </div>
        <Beside streak={flow.streak} hint="Tap the true shadow. The others each have one part off." result={reveal && last && <ObsResult last={last} miss="+0 · that shadow has a part off" />} />
      </div>
    </div>
  );
}
