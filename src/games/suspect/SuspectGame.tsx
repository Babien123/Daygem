"use client";

import { type CSSProperties, useMemo } from "react";
import type { GameViewProps } from "@/platform/types";
import { Beside, ObsResult } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import { ClueIcon, Figure } from "./Figure";
import { createLineups, fits, ROUNDS } from "./logic";
import s from "./Suspect.module.css";

export function SuspectGame({ seed, onFinish }: GameViewProps) {
  const lineups = useMemo(() => createLineups(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => lineups[i]!.timeMs, revealMs: 1600, missRevealMs: 2800, onFinish });
  const lu = lineups[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;
  const picked = last && last.pick >= 0 ? lu.people[last.pick] : undefined;
  const them = lu.people[lu.answer]!;

  return (
    <div className={s.game} data-testid="suspect" data-phase={flow.phase} data-round={flow.index} data-answer={lu.answer}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "That's them" : last?.pick === -1 ? "They got away" : "Wrong person") : "Find the suspect"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: lu.timeMs }}
      />
      <div className={s.play}>
        <div className={`${toys.cream} ${s.card}`} key={flow.index}>
          <span className={s.witness}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M1.5 12 Q12 -1.5 22.5 12 Q12 25.5 1.5 12 Z" fill="#fff" stroke="#4338d8" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="4.6" fill="#ff9d1c" />
              <circle cx="12" cy="12" r="2.1" fill="#3a1a98" />
            </svg>
            Witness says
          </span>
          <div className={s.clues}>
            {lu.clues.map((c, i) => {
              const broke = picked && !last?.correct && !fits(picked, c);
              return (
                <span key={c.trait} className={s.chip} data-broke={broke || undefined} style={{ "--d": `${120 + i * 90}ms` } as CSSProperties}>
                  <ClueIcon {...c} className={toys.keeps} />
                  {c.text}
                </span>
              );
            })}
          </div>
        </div>
        <div className={s.wrap}>
          <div className={`${k.stage} ${s.scene}`} data-reveal={reveal || undefined} data-won={(reveal && last?.correct) || undefined} style={{ "--cols": lu.cols, "--rows": lu.rows } as CSSProperties}>
            <svg viewBox="0 0 400 400" className={s.lamps} preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="suspect-lamp" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="400">
                  <stop offset="0" stopColor="#aebaff" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#aebaff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M36 -8 H60 L236 400 H20 Z M340 -8 H364 L380 400 H164 Z M190 -8 H210 L290 400 H110 Z" fill="url(#suspect-lamp)" />
            </svg>
            {reveal && <span className={s.cone} style={{ left: `${them.x}%`, height: `calc(${them.y}% + var(--w) * 0.72)` }} aria-hidden />}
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
                  style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: Math.round(p.y), "--s": p.scale, "--d": `${(i * 23) % 260}ms`, "--b": `${-((i * 37) % 24) / 10}s` } as CSSProperties}
                >
                  <svg viewBox="0 0 40 56" className={`${s.fig} ${toys.keeps}`} aria-hidden>
                    <Figure {...p} mood={state === "answer" ? "caught" : state === "picked" ? "cross" : "calm"} />
                  </svg>
                  {state === "answer" && <Brackets good={last?.correct} />}
                  {state === "picked" && (
                    <span className={s.cross} aria-hidden>
                      <svg viewBox="0 0 10 10">
                        <path d="M2.6 2.6 L7.4 7.4 M7.4 2.6 L2.6 7.4" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
                      </svg>
                    </span>
                  )}
                  {state === "answer" && last?.correct && <Spark tone="good" sparks={12} spread={50} />}
                </button>
              );
            })}
          </div>
        </div>
        <Beside
          streak={flow.streak}
          hint="Every word has to fit. Tap the one person who matches."
          result={reveal && last && <ObsResult last={last} timeout="Out of time · they got away" miss="+0 · that one breaks the description" />}
        />
      </div>
    </div>
  );
}

/** The four corners from the cover, closing in on the suspect. */
function Brackets({ good }: { good?: boolean }) {
  const d = "M2 13 V6 Q2 2 6 2 H13 M35 2 H42 Q46 2 46 6 V13 M46 51 V58 Q46 62 42 62 H35 M13 62 H6 Q2 62 2 58 V51";
  return (
    <svg viewBox="0 0 48 64" className={s.brackets} data-good={good || undefined} aria-hidden>
      <path d={d} stroke="#261f8c" strokeWidth="5.4" />
      <path d={d} />
    </svg>
  );
}
