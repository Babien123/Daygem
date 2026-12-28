"use client";

import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HUES, type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { SolveBurst } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createPies, isSolved, PIES, pieMs, type Result, scorePie, sliceSum, slicesOf } from "./logic";
import s from "./Slices.module.css";

/** The whole pie is golden. Cut it, and every slice takes a colour of its own. */
const WHOLE: HueId = "gold";
const HUE: readonly HueId[] = ["teal", "pink", "blue", "orange", "lime", "orchid", "ice", "ruby"];
const hueOf = (tone: number): HueId => (tone < 0 ? WHOLE : HUE[tone % HUE.length]!);

const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
const pt = (r: number, deg: number) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))] as const;
const P = (r: number, deg: number) => pt(r, deg).map((v) => v.toFixed(2)).join(" ");
const big = (a0: number, a1: number) => (a1 - a0 > 180 ? 1 : 0);
const sector = (r0: number, r1: number, a0: number, a1: number) => `M ${P(r0, a0)} L ${P(r1, a0)} A ${r1} ${r1} 0 ${big(a0, a1)} 1 ${P(r1, a1)} L ${P(r0, a1)} A ${r0} ${r0} 0 ${big(a0, a1)} 0 ${P(r0, a0)} Z`;
const arc = (r: number, a0: number, a1: number) => `M ${P(r, a0)} A ${r} ${r} 0 ${big(a0, a1)} 1 ${P(r, a1)}`;
const HUB = 21;
const RIM = 90;
/** How thick the pie is. */
const DEEP = 9;
const CRUMBS = [0, 1, 2, 3, 4, 5, 6, 7];

/** A slice keeps its colour when something is cut off from it. What was cut off gets a new one. */
function recolour(n: number, slices: readonly number[][], before: readonly number[]): number[] {
  const tones = Array.from({ length: n }, () => -1);
  const used = new Set<number>();
  const give = (slice: readonly number[], tone: number) => {
    used.add(tone);
    for (const w of slice) tones[w] = tone;
  };
  const fresh: number[][] = [];
  for (const slice of [...slices].sort((a, b) => b.length - a.length)) {
    const kept = slice.map((w) => before[w]!).find((t) => t >= 0 && !used.has(t));
    if (kept === undefined) fresh.push(slice);
    else give(slice, kept);
  }
  let tone = 0;
  for (const slice of fresh) {
    while (used.has(tone)) tone++;
    give(slice, tone);
  }
  return tones;
}

export function SlicesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const pies = useMemo(() => createPies(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = pieMs(difficulty);
  const [index, setIndex] = useState(0);
  const p = pies[index]!;
  const n = p.wedges.length;
  const [cuts, setCuts] = useState<number[]>([]);
  const [tones, setTones] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  /** The knife's last cut. */
  const [slash, setSlash] = useState<{ n: number; cut: number } | null>(null);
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
      if (solved) sfx.solved();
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

  const lay = (next: number[]) => {
    setCuts(next);
    setTones((t) => recolour(n, slicesOf(n, next), t));
  };

  const toggle = (c: number) => {
    if (res) return;
    const next = cuts.includes(c) ? cuts.filter((x) => x !== c) : [...cuts, c].sort((a, b) => a - b);
    const m = moves + 1;
    lay(next);
    setMoves(m);
    if (next.length > cuts.length) setSlash({ n: m, cut: c });
    if (isSolved(p, next)) return finishPie(true, m);
    if (next.length === p.k) sfx.wrong();
    else if (next.length > cuts.length) sfx.place();
    else sfx.back();
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < PIES) {
      setCuts([]);
      setTones([]);
      setMoves(0);
      setSlash(null);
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
  const gaveWay = !!res && !res.solved;
  const shownCuts = gaveWay ? p.cuts : cuts;
  const slices = slicesOf(n, shownCuts);
  const shownTones = gaveWay ? recolour(n, slices, tones) : tones;
  const sliceOf = new Map<number, number>();
  slices.forEach((sl, i) => sl.forEach((w) => sliceOf.set(w, i)));
  const sums = slices.map((sl) => ({ tone: shownTones[sl[0]!]!, sum: sliceSum(p.wedges, sl) }));
  const allEqual = shownCuts.length === p.k && sums.every((v) => v.sum === sums[0]!.sum);
  const off = !allEqual && shownCuts.length === p.k;
  const step = 360 / n;
  const served = !!res;
  const apart = slices.length === 0 ? 0 : served ? 9 : 4.5;

  const wedges = p.wedges.map((v, w) => {
    const slice = slices[sliceOf.get(w) ?? -1];
    const [dx, dy] = slice ? pt(apart, slice[0]! * step + (slice.length * step) / 2) : [0, 0];
    return { v, w, a0: w * step, a1: (w + 1) * step, dx, dy, hue: hueOf(shownTones[w] ?? -1) };
  });
  const cells = Math.max(p.k, sums.length);
  const digits = Math.min(24, 8.5 + 130 / n);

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
            <PointsLine points={res.points} parts={[`${res.base} pie`, `${res.speed} speed${res.penalty ? ` − ${res.penalty} extra cuts` : ""}`]} multiplier={res.multiplier} silent />
          ) : (
            <Miss>Time&apos;s up · this was the way</Miss>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `p${index}`, ms: ROUND_MS } : null}
        wins={results.map((r) => r.solved)}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-result={res ? (res.solved ? "solved" : "timeout") : undefined}>
          <svg className={s.pie} viewBox="-111 -109 222 224" aria-label={`Pie with ${n} wedges`} key={`p${index}`}>
            <defs>
              {[WHOLE, ...HUE].map((h) => (
                <radialGradient key={h} id={`slices-${h}`} gradientUnits="userSpaceOnUse" cx="-26" cy="-54" r="150">
                  <stop offset=".08" stopColor={HUES[h].a} />
                  <stop offset="1" stopColor={HUES[h].b} />
                </radialGradient>
              ))}
              <linearGradient id="slices-plate" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className={s.plateA} />
                <stop offset="1" className={s.plateB} />
              </linearGradient>
            </defs>
            <circle cy="7" r="106" className={s.plateSide} />
            <circle r="106" fill="url(#slices-plate)" />
            <circle r="105" className={s.plateRim} />
            <circle cy="3" r="93" className={s.plateWell} />
            {wedges.map(({ w, a0, a1, dx, dy, hue }) => (
              <path key={`side${w}`} d={sector(HUB, RIM, a0, a1)} className={s.side} style={{ transform: `translate(${dx}px, ${dy + DEEP}px)`, fill: HUES[hue].lo, stroke: HUES[hue].lo }} />
            ))}
            {wedges.map(({ v, w, a0, a1, dx, dy, hue }) => {
              const [tx, ty] = pt((HUB + RIM) / 2 + 9, (a0 + a1) / 2);
              const c = HUES[hue];
              return (
                <g key={`top${w}`} className={s.top} style={{ transform: `translate(${dx}px, ${dy}px)` }}>
                  <path d={sector(HUB, RIM, a0, a1)} fill={`url(#slices-${hue})`} stroke={c.mid} strokeWidth="1.1" strokeLinejoin="round" />
                  <path d={arc(RIM - 2.6, a0 + 1.6, a1 - 1.6)} className={s.crust} stroke={`rgb(${c.tint})`} />
                  <text x={tx} y={ty + digits * 0.35} fontSize={digits} className={s.val} stroke={c.mid} textAnchor="middle" data-testid="slices-wedge">
                    {v}
                  </text>
                </g>
              );
            })}
            {Array.from({ length: n }, (_, c) => {
              const a = (c + 1) * step;
              const on = shownCuts.includes(c);
              const [x0, y0] = pt(HUB + 2, a);
              const [x1, y1] = pt(RIM - 1, a);
              const [hx, hy] = pt(99, a);
              const hit = `M ${P(HUB, a - step * 0.4)} L ${P(106, a - step * 0.4)} L ${P(106, a + step * 0.4)} L ${P(HUB, a + step * 0.4)} Z`;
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
                  <line x1={x0} y1={y0} x2={x1} y2={y1} className={s.line} data-alone={(on && slices.length === 0) || undefined} />
                  <circle cx={hx} cy={hy} r="3" className={s.notch} />
                  {on && (
                    <g className={s.pin} style={{ transformOrigin: `${hx}px ${hy}px` }}>
                      <circle cx={hx} cy={hy + 1.6} r="6.4" fill={HUES.gold.lo} />
                      <circle cx={hx} cy={hy} r="6.4" fill={HUES.gold.a} />
                      <circle cx={hx - 1.8} cy={hy - 2.2} r="2" fill="#fff" opacity=".8" />
                    </g>
                  )}
                </g>
              );
            })}
            <circle cy="4" r={HUB - 2.5} className={s.hubSide} />
            <circle r={HUB - 2.5} fill="#fff" />
            <text y="9.2" className={s.k} textAnchor="middle">
              {p.k}
            </text>
            {slash && !gaveWay && (
              <g key={`cut${slash.n}`} style={{ transform: `rotate(${(slash.cut + 1) * step}deg)` }} aria-hidden>
                <path d={`M0 ${-RIM - 17} L2.6 ${-HUB - 26} L0 ${-HUB} L-2.6 ${-HUB - 26} Z`} className={s.blade} />
                {CRUMBS.map((i) => (
                  <circle key={i} r={1.2 + (i % 3) * 0.7} cy={-34 - i * 7.6} className={s.crumb} fill={HUES[hueOf(i % 2 ? (shownTones[slash.cut] ?? -1) : (shownTones[(slash.cut + 1) % n] ?? -1))].a} style={{ ["--x" as string]: `${(i % 2 ? -1 : 1) * (9 + ((i * 5) % 9))}px`, ["--y" as string]: `${-6 + ((i * 7) % 12)}px` }} />
                ))}
              </g>
            )}
          </svg>
          {res?.solved && <SolveBurst tone={res.extra === 0 ? "perfect" : "good"} word={res.extra === 0 ? "Perfect cut!" : "All equal!"} />}
        </div>

        <div className={s.side_}>
          <div className={s.sums} data-ok={allEqual || undefined} data-off={off ? (moves % 2 ? "a" : "b") : undefined} data-many={cells > 6 || undefined} aria-live="polite">
            {Array.from({ length: cells }, (_, i) => {
              const v = sums[i];
              return v ? (
                <span key={`t${v.tone}`} className={`${k.tile} ${s.sum} num`} style={{ ...paint(allEqual ? "green" : hueOf(v.tone)), ["--i" as string]: i }} data-extra={i >= p.k || undefined}>
                  <span key={v.sum}>{v.sum}</span>
                </span>
              ) : (
                <span key={`e${i}`} className={`${k.slot} ${s.none}`} aria-hidden>
                  ?
                </span>
              );
            })}
          </div>
          {!res ? (
            <>
              <p className={`${k.hint} ${s.hint}`} data-over={shownCuts.length > p.k || undefined}>
                {shownCuts.length === 0 ? "Tap the lines between the pieces to cut." : shownCuts.length === 1 ? "One cut doesn't make a slice yet. Cut again." : shownCuts.length > p.k ? `${shownCuts.length} cuts, and only ${p.k} allowed. Take one back.` : `${shownCuts.length} of ${p.k} cuts made.`}
              </p>
              <div className={s.bar}>
                <span className={s.total}>
                  Pie total <b className="num">{p.share * p.k}</b>
                </span>
                <Tools className={s.tools}>
                  <Tool
                    icon="clear"
                    disabled={cuts.length === 0}
                    onClick={() => {
                      lay([]);
                      setSlash(null);
                      sfx.back();
                    }}
                  >
                    Clear cuts
                  </Tool>
                </Tools>
              </div>
            </>
          ) : (
            <div className={s.done}>
              <p className={`${k.hint} ${s.hint}`}>
                {p.k} slices of {p.share} each{res.solved && res.extra === 0 ? ", without a wasted cut." : "."}
              </p>
              <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll} data-testid="slices-next">
                {index + 1 < PIES ? "Next pie →" : "See results →"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
