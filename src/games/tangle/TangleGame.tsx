"use client";

import { type CSSProperties, useEffect, useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { Beside, ObsResult } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { createKnots, ROUNDS, slotX } from "./logic";
import { measure, Rail, Rope, ropePath } from "./Ropes";
import s from "./Tangle.module.css";

export function TangleGame({ seed, onFinish }: GameViewProps) {
  const knots = useMemo(() => createKnots(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => knots[i]!.timeMs, revealMs: 1700, missRevealMs: 2600, onFinish });
  const knot = knots[flow.index]!;
  const [board, { w, h }] = useSize();
  const room = useMemo(() => measure(knot, w, h), [knot, w, h]);
  const paths = useMemo(() => (room.w ? Array.from({ length: knot.strands }, (_, i) => ropePath(knot, i, room)) : []), [knot, room]);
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
    <div className={s.game} data-testid="tangle" data-phase={flow.phase} data-round={flow.index} data-answer={knot.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Followed it" : last?.pick === -1 ? "Out of time" : "Lost the thread") : "Where does it come out?"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: knot.timeMs }}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} ref={board} data-reveal={reveal || undefined} data-won={(reveal && last?.correct) || undefined}>
          {paths.length > 0 && (
            <svg key={flow.index} viewBox={`0 0 ${w} ${h}`} className={s.svg} aria-hidden>
              <g className={s.knot}>
                {knot.order.map((st) => (
                  <Rope key={st} d={paths[st]!} wide={room.wide} />
                ))}
              </g>
              {reveal && <Rope d={paths[knot.start]!} wide={room.wide * 1.12} gold />}
              <Rail knot={knot} m={room} lit={!reveal} />
            </svg>
          )}
          {/* The light runs down the rope it was, to the way out. */}
          {reveal && paths.length > 0 && <i className={s.runner} style={{ offsetPath: `path("${paths[knot.start]}")`, "--r": `${room.wide * 1.5}px` } as CSSProperties} aria-hidden />}
          {Array.from({ length: knot.strands }, (_, slot) => {
            const state = reveal ? (slot === knot.answer ? "answer" : slot === last?.pick ? "picked" : "dim") : undefined;
            return (
              <span key={`${flow.index}-${slot}`} className={s.exit} style={{ left: `${slotX(slot, knot.strands)}%`, "--n": knot.strands } as CSSProperties}>
                <button
                  type="button"
                  className={`${k.tile} ${s.end}`}
                  data-tone={state === "answer" ? "good" : state === "picked" ? "bad" : "room"}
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
              </span>
            );
          })}
        </div>
        <Beside
          alone
          streak={flow.streak}
          hint={
            <span>
              Eyes only · tap the exit<span className={k.keys}>, or press 1–9</span>
            </span>
          }
          result={reveal && last && <ObsResult last={last} />}
        />
      </div>
    </div>
  );
}
