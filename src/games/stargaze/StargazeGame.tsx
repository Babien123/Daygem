"use client";

import { useMemo, useState } from "react";
import type { GameViewProps } from "@/platform/types";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { useObsRounds } from "@/games/kit/observation-rounds";
import { ObsFooter, obsStyles as o } from "@/games/kit/observation-rounds-ui";
import { createSkies, FIELD, isFind, ROUNDS, type Sky, starRadius } from "./logic";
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

  return (
    <div className={o.game} data-testid="stargaze" data-phase={flow.phase} data-round={flow.index} data-cx={sky.cx} data-cy={sky.cy} data-decoy={sky.decoy.length ? `${sky.stars[sky.decoy[0]!]!.x},${sky.stars[sky.decoy[0]!]!.y}` : ""}>
      <GameHud
        round={flow.index + 1}
        rounds={ROUNDS}
        prompt={reveal ? (last?.correct ? "Found it" : last?.pick === -1 ? "Out of time" : "Not that one") : "Find the constellation"}
        score={flow.score}
        timer={reveal ? null : { key: `t${flow.index}`, ms: sky.timeMs }}
      />
      <ComboMeter streak={flow.streak} multiplier={flow.multiplier} />
      <div className={s.layout}>
        <Card sky={sky} />
        <div className={s.sky} data-reveal={reveal || undefined}>
          <button type="button" className={s.hit} onClick={onTap} disabled={reveal} data-testid="stargaze-sky" aria-label="Night sky: tap the constellation">
            <svg key={flow.index} viewBox={`0 0 ${FIELD} ${FIELD}`} className={s.svg} aria-hidden>
              {reveal &&
                sky.lines.map(([a, b], i) => {
                  const p = sky.stars[sky.real[a]!]!;
                  const q = sky.stars[sky.real[b]!]!;
                  return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className={s.line} style={{ animationDelay: `${i * 120}ms` }} />;
                })}
              {sky.stars.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={starRadius(p.mag)} className={s.star} data-mag={p.mag} data-real={(reveal && sky.real.includes(i)) || undefined} data-decoy={(reveal && sky.decoy.includes(i)) || undefined} style={{ animationDelay: `${-p.tw}s` }} />
              ))}
              {reveal && <circle cx={sky.cx} cy={sky.cy} r={sky.reach} className={s.ring} data-good={last?.correct || undefined} />}
              {reveal && myTap && <circle cx={myTap.x} cy={myTap.y} r={1.8} className={s.tap} data-good={last?.correct || undefined} />}
            </svg>
          </button>
          <Bursts bursts={bursts} />
        </div>
      </div>
      <ObsFooter last={last} hint={sky.decoy.length ? "One near copy has a star out of place. Don't fall for it." : "Tap anywhere on the constellation"} missText="+0 · that was the wrong patch of sky" />
    </div>
  );
}

/** The constellation as a little star chart, scaled to fit. */
function Card({ sky }: { sky: Sky }) {
  return (
    <div className={s.card} key={sky.index}>
      <span className={s.cardLabel}>Look for</span>
      <svg viewBox="-15 -15 30 30" className={s.cardSvg} aria-hidden>
        {sky.lines.map(([a, b], i) => (
          <line key={i} x1={sky.shape[a]!.x} y1={sky.shape[a]!.y} x2={sky.shape[b]!.x} y2={sky.shape[b]!.y} className={s.cardLine} />
        ))}
        {sky.shape.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={starRadius(p.mag) * 1.15} className={s.cardStar} />
        ))}
      </svg>
      {sky.rotation !== 0 && <span className={s.turned}>may be turned a little</span>}
    </div>
  );
}
