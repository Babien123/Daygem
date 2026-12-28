"use client";

import { type CSSProperties, useMemo } from "react";
import { Beside, ObsResult } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import type { GameViewProps } from "@/platform/types";
import { createBoards, ROUNDS } from "./logic";
import { GlassDefs, TileShape } from "./Tile";
import s from "./Kaleido.module.css";

const WHY = { color: "wrong colour", shape: "wrong shape", orient: "turned the wrong way" } as const;

export function KaleidoGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => boards[i]!.timeMs, revealMs: 1600, missRevealMs: 3000, onFinish });
  const b = boards[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;

  return (
    <div className={s.game} data-testid="kaleido" data-phase={flow.phase} data-round={flow.index} data-answer={b.answer} data-symmetry={b.symmetry}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Pattern fixed" : last?.pick === -1 ? "Out of time" : "That one fits") : "Find the misfit tile"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: b.timeMs }}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.board}`} data-reveal={reveal || undefined} data-won={last?.correct || undefined}>
            <GlassDefs />
            <div className={s.grid} key={flow.index} style={{ "--n": b.size } as CSSProperties}>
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
                    style={{ "--d": `${Math.round(ring * 60)}ms` } as CSSProperties}
                  >
                    <span className={s.pane}>
                      <svg viewBox="0 0 10 10" className={toys.keeps} aria-hidden>
                        <TileShape tile={t} />
                      </svg>
                    </span>
                    {state === "answer" && last?.correct && <Spark tone="great" sparks={16} spread={80} />}
                  </button>
                );
              })}
            </div>
            {/* The two mirrors, or the pin the pattern turns around. */}
            {b.symmetry === "mirror" ? (
              <>
                <span className={s.mirror} aria-hidden />
                <span className={s.mirror} data-flat aria-hidden />
              </>
            ) : (
              <span className={s.pin} aria-hidden>
                <svg viewBox="-10 -10 20 20" className={toys.keeps}>
                  <circle r="9" fill="#ffb01f" stroke="#a34a00" strokeWidth="1" />
                  {[0, 90, 180, 270].map((a) => (
                    <path key={a} d="M0 0 Q1 -6.4 6 -5.4 Q4.6 -1.6 0 0 Z" fill="#fff" transform={`rotate(${a})`} />
                  ))}
                </svg>
              </span>
            )}
          </div>
        </div>
        <Beside
          alone
          streak={flow.streak}
          hint={b.symmetry === "mirror" ? "Mirrored left to right and top to bottom. One tile isn't." : "Turned four ways, like a pinwheel. One tile isn't."}
          result={last && <ObsResult last={last} timeout={`Out of time · it was ${WHY[b.broke]}`} miss={`+0 · the odd one was ${WHY[b.broke]}`} />}
        />
      </div>
    </div>
  );
}
