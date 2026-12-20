"use client";

import { useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { ObsFooter, obsStyles as o } from "@/games/kit/observation-rounds-ui";
import { createBoards, ROUNDS } from "./logic";
import { TileShape } from "./Tile";
import s from "./Kaleido.module.css";

const WHY = { color: "wrong colour", shape: "wrong shape", orient: "turned the wrong way" } as const;

export function KaleidoGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => boards[i]!.timeMs, revealMs: 1600, missRevealMs: 3000, onFinish });
  const b = boards[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;

  return (
    <div className={o.game} data-testid="kaleido" data-phase={flow.phase} data-round={flow.index} data-answer={b.answer} data-symmetry={b.symmetry}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Pattern fixed" : last?.pick === -1 ? "Out of time" : "That one fits") : "Find the misfit tile"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: b.timeMs }}
      />
      <ComboMeter streak={flow.streak} multiplier={flow.multiplier} />
      <div className={s.board} data-reveal={reveal || undefined} data-symmetry={b.symmetry}>
        <span className={s.axisV} aria-hidden />
        <span className={s.axisH} aria-hidden />
        <div className={s.grid} key={flow.index} style={{ gridTemplateColumns: `repeat(${b.size}, 1fr)` }}>
          {b.tiles.map((t, i) => {
            const state = reveal ? (i === b.answer ? "answer" : i === last?.pick ? "picked" : b.partners.includes(i) ? "partner" : "dim") : undefined;
            const r = Math.floor(i / b.size);
            const c = i % b.size;
            const ring = Math.max(Math.abs(r - (b.size - 1) / 2), Math.abs(c - (b.size - 1) / 2));
            return (
              <button
                key={i}
                type="button"
                className={s.tile}
                data-state={state}
                data-testid="kaleido-tile"
                data-i={i}
                disabled={reveal}
                onClick={() => flow.answer(i === b.answer, i)}
                aria-label={`Tile row ${r + 1}, column ${c + 1}`}
                style={{ animationDelay: `${Math.round(ring * 45)}ms` }}
              >
                <svg viewBox="0 0 10 10" className={s.svg} aria-hidden>
                  <TileShape tile={t} />
                </svg>
                {state === "answer" && last?.correct && <Spark tone="good" sparks={12} spread={46} />}
              </button>
            );
          })}
        </div>
      </div>
      <ObsFooter
        last={last}
        hint={b.symmetry === "mirror" ? "Mirrored left to right and top to bottom. One tile isn't." : "Turned four ways, like a pinwheel. One tile isn't."}
        timeoutText={`Out of time · it was ${WHY[b.broke]}`}
        missText={`+0 · the odd one was ${WHY[b.broke]}`}
      />
    </div>
  );
}
