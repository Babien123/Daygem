"use client";

import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPies, isSolved, PIES, pieMs, type Result, scorePie, sliceSum, slicesOf } from "./logic";
import s from "./Slices.module.css";

/** Slice fills, in order round the pie. Plain hex (animated SVG). */
const TONES = ["#3b3220", "#2b2547", "#1f3a33", "#40242c", "#23324a"];
const EDGES = ["#f0c866", "#a597ff", "#5bd99a", "#ff8a9a", "#7fb6ff"];

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const pt = (r: number, deg: number) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))] as const;
const P = (r: number, deg: number) => pt(r, deg).map((v) => v.toFixed(2)).join(" ");
function sector(r0: number, r1: number, a0: number, a1: number) {
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M ${P(r0, a0)} L ${P(r1, a0)} A ${r1} ${r1} 0 ${big} 1 ${P(r1, a1)} L ${P(r0, a1)} A ${r0} ${r0} 0 ${big} 0 ${P(r0, a0)} Z`;
}
const HUB = 22;
const RIM = 90;

export function SlicesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const pies = useMemo(() => createPies(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = pieMs(difficulty);
  const [index, setIndex] = useState(0);
  const p = pies[index]!;
  const n = p.wedges.length;
  const [cuts, setCuts] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [burst, setBurst] = useState(0);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const res = results.length > index ? results[index] : undefined;

  const finishPie = useCallback(
    (solved: boolean, m: number) => {
      if (resultsRef.current.length > index) return;
      const r = scorePie(p, solved, performance.now() - shownAt.current, m, streakOf(resultsRef.current, (x) => x.solved), ROUND_MS);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      if (solved) {
        setBurst((b) => b + 1);
        sfx.solved();
      }
    },
    [p, index, ROUND_MS],
  );
  const timeUp = useRef(() => {});
  timeUp.current = () => finishPie(false, moves);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUp.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, ROUND_MS]);

  const toggle = (c: number) => {
    if (res) return;
    const next = cuts.includes(c) ? cuts.filter((x) => x !== c) : [...cuts, c].sort((a, b) => a - b);
    const m = moves + 1;
    setCuts(next);
    setMoves(m);
    if (isSolved(p, next)) return finishPie(true, m);
    if (next.length === p.k) sfx.wrong();
    else if (next.length > cuts.length) sfx.place();
    else sfx.back();
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < PIES) {
      setCuts([]);
      setMoves(0);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((r) => r.solved && r.extra === 0),
    });
  }, [index, onFinish]);

  // After a timeout, show the real cuts.
  const shownCuts = res && !res.solved ? p.cuts : cuts;
  const slices = slicesOf(n, shownCuts);
  const sliceOf = new Map<number, number>();
  slices.forEach((sl, k) => sl.forEach((w) => sliceOf.set(w, k)));
  const sums = slices.map((sl) => sliceSum(p.wedges, sl));
  const allEqual = shownCuts.length === p.k && sums.every((v) => v === sums[0]);
  const step = 360 / n;
  const served = !!res;

  const onKey = (e: KeyboardEvent, c: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(c);
    }
  };

  return (
    <div className={s.game} data-testid="slices" data-round={index} data-solution={p.cuts.join(",")} data-result={res ? (res.solved ? "solved" : "timeout") : undefined}>
      <GameHud
        round={index + 1}
        rounds={PIES}
        label="Pie"
        prompt={
          !res ? (
            `Cut ${p.k} equal slices`
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} pie`, `${res.speed} speed`, ...(res.penalty ? [`−${res.penalty} extra cuts`] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <span className={s.bad}>
              <MissSound />
              Time&apos;s up · this was the way
            </span>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `p${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.pieWrap} key={`p${index}`} data-served={served || undefined}>
        <Burst k={burst} big />
        <svg className={s.pie} viewBox="-100 -100 200 200" aria-label={`Pie with ${n} wedges`}>
          {p.wedges.map((v, w) => {
            const a0 = w * step;
            const a1 = (w + 1) * step;
            const k = sliceOf.get(w);
            const mid = slices[k ?? -1] ? (slices[k!]!.length * step) / 2 + slices[k!]![0]! * step : 0;
            const [dx, dy] = served && k !== undefined ? pt(5, mid) : [0, 0];
            const [tx, ty] = pt((HUB + RIM) / 2 + 6, (a0 + a1) / 2);
            return (
              <g key={w} className={s.wedgeG} style={{ transform: `translate(${dx}px, ${dy}px)` }}>
                <path d={sector(HUB, RIM, a0, a1)} className={s.wedge} style={{ fill: k !== undefined ? TONES[k % TONES.length] : w % 2 ? "#1d1d23" : "#24232a" }} />
                <text x={tx} y={ty + 5} className={s.val} textAnchor="middle" data-testid="slices-wedge">
                  {v}
                </text>
              </g>
            );
          })}
          {Array.from({ length: n }, (_, c) => {
            const a = (c + 1) * step;
            const on = shownCuts.includes(c);
            const [x0, y0] = pt(HUB - 4, a);
            const [x1, y1] = pt(RIM + 6, a);
            const [hx, hy] = pt(RIM + 4, a);
            const hit = `M ${P(HUB, a - step * 0.34)} L ${P(99, a - step * 0.34)} L ${P(99, a + step * 0.34)} L ${P(HUB, a + step * 0.34)} Z`;
            return (
              <g
                key={c}
                className={s.cut}
                data-on={on || undefined}
                data-cut={c}
                role="button"
                tabIndex={res ? -1 : 0}
                aria-pressed={on}
                aria-label={`Cut between ${p.wedges[c]} and ${p.wedges[(c + 1) % n]}`}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse" && e.button !== 0) return;
                  e.preventDefault();
                  toggle(c);
                }}
                onKeyDown={(e) => onKey(e, c)}
              >
                <path d={hit} className={s.hit} />
                <line x1={x0} y1={y0} x2={x1} y2={y1} className={s.line} />
                <circle cx={hx} cy={hy} r={on ? 4.2 : 2.6} className={s.knob} />
              </g>
            );
          })}
          <circle r={HUB - 3} className={s.hub} />
          <text y="2" className={s.k} textAnchor="middle">
            {p.k}
          </text>
          <text y="12" className={s.kLabel} textAnchor="middle">
            SLICES
          </text>
        </svg>
      </div>
      <div className={s.sums} data-ok={allEqual || undefined} aria-live="polite">
        {slices.length === 0 ? (
          <span className={s.hint}>{shownCuts.length === 1 ? "One cut doesn't make a slice yet. Cut again." : "Tap the lines between wedges to cut."}</span>
        ) : (
          sums.map((v, k) => (
            <span key={k} className={s.chip} style={{ borderColor: EDGES[k % EDGES.length], color: EDGES[k % EDGES.length] }}>
              <b className="num">{v}</b>
            </span>
          ))
        )}
        {slices.length > 0 && !res && (
          <span className={s.count} data-over={shownCuts.length > p.k || undefined}>
            {shownCuts.length} / {p.k} cuts
          </span>
        )}
      </div>
      <div className={s.actions}>
        {!res ? (
          <>
            <button
              type="button"
              className={s.ghost}
              disabled={cuts.length === 0}
              onClick={() => {
                setCuts([]);
                sfx.back();
              }}
            >
              Clear cuts
            </button>
            <span className={s.status}>
              Pie total <b className="num">{p.share * p.k}</b> · {moves} move{moves === 1 ? "" : "s"}
            </span>
          </>
        ) : (
          <button type="button" className={s.primary} onClick={next} ref={focusNoScroll} data-testid="slices-next">
            {index + 1 < PIES ? "Next pie" : "See results"}
          </button>
        )}
      </div>
    </div>
  );
}
