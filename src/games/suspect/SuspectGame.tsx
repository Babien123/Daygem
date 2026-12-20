"use client";

import { useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { ObsFooter, obsStyles as o } from "@/games/kit/observation-rounds-ui";
import { COAT_FILL, Figure } from "./Figure";
import { type Coat, createLineups, fits, ROUNDS } from "./logic";
import s from "./Suspect.module.css";

export function SuspectGame({ seed, onFinish }: GameViewProps) {
  const lineups = useMemo(() => createLineups(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => lineups[i]!.timeMs, revealMs: 1600, missRevealMs: 2800, onFinish });
  const lu = lineups[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;
  const picked = last && last.pick >= 0 ? lu.people[last.pick] : undefined;

  return (
    <div className={o.game} data-testid="suspect" data-phase={flow.phase} data-round={flow.index} data-answer={lu.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "That's them" : last?.pick === -1 ? "They got away" : "Wrong person") : "Find the suspect"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: lu.timeMs }}
      />
      <div className={s.card} key={flow.index}>
        <span className={s.witness}>Witness says</span>
        <div className={s.clues}>
          {lu.clues.map((c) => {
            const broke = picked && !last?.correct && !fits(picked, c);
            return (
              <span key={c.trait} className={s.chip} data-broke={broke || undefined} data-neg={c.text.startsWith("No") || undefined}>
                {c.trait === "coat" && <i className={s.swatch} style={{ background: COAT_FILL[c.value as Coat] }} />}
                {c.text}
              </span>
            );
          })}
        </div>
      </div>
      <ComboMeter streak={flow.streak} multiplier={flow.multiplier} />
      <div className={s.scene} data-reveal={reveal || undefined} style={{ ["--ar" as string]: (lu.cols / (lu.rows * 1.34)).toFixed(3) }}>
        {lu.people.map((p, i) => {
          const state = reveal ? (i === lu.answer ? "answer" : i === last?.pick ? "picked" : "dim") : undefined;
          return (
            <button
              key={`${flow.index}-${i}`}
              type="button"
              className={s.person}
              data-state={state}
              data-testid="suspect-person"
              data-i={i}
              disabled={reveal}
              onClick={() => flow.answer(i === lu.answer, i)}
              aria-label={`Person ${i + 1}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${(100 / lu.cols) * 0.76}%`, zIndex: Math.round(p.y), ["--s" as string]: p.scale, animationDelay: `${(i * 23) % 260}ms` }}
            >
              <svg viewBox="0 0 40 56" className={s.fig} aria-hidden>
                <Figure {...p} />
              </svg>
              {state === "answer" && last?.correct && <Spark tone="good" sparks={12} spread={50} />}
            </button>
          );
        })}
      </div>
      <ObsFooter last={last} hint="Every word has to fit. Tap the one person who matches." timeoutText="Out of time · they got away" missText="+0 · that one breaks the description" />
    </div>
  );
}
