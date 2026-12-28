"use client";

import { type CSSProperties, useMemo, useState } from "react";
import { Beside, ObsResult } from "@/games/headcount/beside";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { Scene } from "@/games/kit/Scene";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { createSkies, FIELD, isFind, ROUNDS, type Sky } from "./logic";
import { StarLight, StarShape, Telescope } from "./Star";
import s from "./Stargaze.module.css";

export function StargazeGame({ seed, onFinish }: GameViewProps) {
  const skies = useMemo(() => createSkies(seed), [seed]);
  const flow = useObsRounds({ rounds: ROUNDS, roundMs: (i) => skies[i]!.timeMs, revealMs: 1800, missRevealMs: 2800, onFinish });
  const sky = skies[flow.index]!;
  const reveal = flow.phase === "reveal";
  const last = flow.last;
  const [tap, setTap] = useState<{ x: number; y: number; round: number } | null>(null);
  const [bursts, addBurst] = useBursts();

  const onTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reveal) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * FIELD;
    const y = ((e.clientY - r.top) / r.height) * FIELD;
    const ok = isFind(sky, x, y);
    setTap({ x, y, round: flow.index });
    flow.answer(ok, 1);
    if (ok) addBurst({ x: sky.cx, y: sky.cy, tone: "great", sparks: 14, spread: 70 });
  };
  const myTap = tap && tap.round === flow.index ? tap : null;
  const won = (reveal && last?.correct) || undefined;

  return (
    <div className={s.game} data-testid="stargaze" data-phase={flow.phase} data-round={flow.index} data-cx={sky.cx} data-cy={sky.cy} data-decoy={sky.decoy.length ? `${sky.stars[sky.decoy[0]!]!.x},${sky.stars[sky.decoy[0]!]!.y}` : ""}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Found it" : last?.pick === -1 ? "Out of time" : "Not that one") : "Find the constellation"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: sky.timeMs }}
      />
      <div className={k.duo}>
        <div className={`${k.fit} ${s.fit}`}>
          <div className={`${k.stage} ${s.board}`} data-reveal={reveal || undefined}>
            <StarLight />
            <Scene kind="hills" className={s.hills} />
            {!reveal && <Meteor key={flow.index} />}
            <Telescope className={s.scope} />
            <div className={s.field}>
              <button type="button" className={s.hit} onClick={onTap} disabled={reveal} data-testid="stargaze-sky" aria-label="Night sky: tap the constellation">
                <svg key={flow.index} viewBox={`0 0 ${FIELD} ${FIELD}`} className={s.svg} aria-hidden>
                  {reveal && (
                    <>
                      <Lines sky={sky} of={sky.decoy} near />
                      <circle cx={sky.cx} cy={sky.cy} r={sky.reach} className={s.ring} data-good={won} />
                      <Lines sky={sky} of={sky.real} />
                    </>
                  )}
                  {sky.stars.map((p, i) => (
                    <g key={i} transform={`translate(${p.x} ${p.y})`}>
                      <g
                        className={s.star}
                        data-mag={p.mag}
                        data-real={(reveal && sky.real.includes(i)) || undefined}
                        data-decoy={(reveal && sky.decoy.includes(i)) || undefined}
                        style={{ "--tw": `${-p.tw}s`, "--d": `${Math.round((p.x + p.y) * 2)}ms` } as CSSProperties}
                      >
                        <StarShape mag={p.mag} />
                      </g>
                    </g>
                  ))}
                  {reveal && myTap && !won && (
                    <g transform={`translate(${myTap.x} ${myTap.y})`}>
                      <g className={s.cross}>
                        <path d="M-2.6 -2.6 L2.6 2.6 M2.6 -2.6 L-2.6 2.6" stroke="#fff" strokeWidth="3" />
                        <path d="M-2.6 -2.6 L2.6 2.6 M2.6 -2.6 L-2.6 2.6" stroke="#ff2f5b" strokeWidth="1.7" />
                      </g>
                    </g>
                  )}
                </svg>
              </button>
              <Bursts bursts={bursts} />
            </div>
            <div className={s.camp}>
              <Chart sky={sky} />
            </div>
          </div>
        </div>
        <Beside
          streak={flow.streak}
          hint={sky.decoy.length ? "One near copy has a star out of place. Don't fall for it." : "Tap anywhere on the constellation"}
          result={reveal && last && <ObsResult last={last} miss="+0 · that was the wrong patch of sky" />}
        >
          <div className={s.desk}>
            <Chart sky={sky} />
          </div>
        </Beside>
      </div>
    </div>
  );
}

/** The lines between a constellation's stars, drawn one after the other. The near copy gets thin red ones, so the star out of place shows. */
function Lines({ sky, of, near }: { sky: Sky; of: readonly number[]; near?: boolean }) {
  if (!of.length) return null;
  const at = (i: number) => sky.stars[of[i]!]!;
  return (
    <g className={s.lines} data-near={near}>
      {sky.lines.map(([a, b], i) => (
        <path key={i} d={`M${at(a).x} ${at(a).y} L${at(b).x} ${at(b).y}`} pathLength={1} style={{ "--d": `${i * 110}ms` } as CSSProperties} />
      ))}
    </g>
  );
}

/** What to look for, seen in a round glass: the constellation with its lines. */
function Chart({ sky }: { sky: Sky }) {
  return (
    <div className={s.chart} key={sky.index}>
      <span className={s.glass}>
        <svg viewBox="-16.5 -16.5 33 33" aria-hidden>
          {sky.lines.map(([a, b], i) => (
            <line key={i} x1={sky.shape[a]!.x} y1={sky.shape[a]!.y} x2={sky.shape[b]!.x} y2={sky.shape[b]!.y} />
          ))}
          {sky.shape.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <StarShape mag={p.mag} />
            </g>
          ))}
        </svg>
      </span>
      <span className={s.words}>
        <strong>Look for</strong>
        {sky.rotation !== 0 && <span>may be turned a little</span>}
      </span>
    </div>
  );
}

/** Now and then a shooting star, as on the cover. */
function Meteor() {
  return (
    <svg viewBox="0 0 60 6" className={s.meteor} aria-hidden>
      <path d="M0 3 L54 1.2 A1.8 1.8 0 0 1 54 4.8 Z" fill="#dbe8ff" />
    </svg>
  );
}
