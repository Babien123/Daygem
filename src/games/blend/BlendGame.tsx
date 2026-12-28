"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { judgedParts, type Tier } from "@/games/kit/estimationScore";
import { Compare, Setter, type Tone } from "@/games/kit/estimation-kit";
import ui from "@/games/kit/EstimationUi.module.css";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Jar } from "./Jar";
import { COLOUR_HEX, type Colour, createRounds, exactShare, gridFor, type Guess, ROUNDS, scoreGuess, sortedLayout, VIEW_H, VIEW_W } from "./logic";
import s from "./Blend.module.css";

type Phase = "show" | "guess" | "reveal";

/** The light and the shaded side of a dot, round its own colour. */
const LIT: Record<Colour, [string, string]> = { violet: ["#c3adff", "#5a24d6"], gold: ["#ffc94a", "#dd640a"], teal: ["#86eadb", "#067f8a"] };
const TONE: Record<Tier, Tone> = { perfect: "good", great: "good", good: "good", off: "near", miss: "bad" };
/** The bar under the sorted dots: where it starts, how long it is, how far down its middle is. */
const BAR = { at: 8, len: VIEW_W - 16, mid: 92.5, thick: 5 };

export function BlendGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const [value, setValue] = useState(50);
  const [touched, setTouched] = useState(false);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [sorted, setSorted] = useState(false);
  const guessesRef = useRef<Guess[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const lastSlide = useRef(0);
  const [fieldRef, field] = useSize();
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const layout = useMemo(() => sortedLayout(r), [r]);

  useEffect(() => {
    if (!gameStart.current) gameStart.current = performance.now();
    const t = window.setTimeout(() => {
      askedAt.current = performance.now();
      setPhase("guess");
    }, r.showMs);
    return () => window.clearTimeout(t);
  }, [index, r.showMs]);

  // Sort the dots a beat after the reveal starts.
  useEffect(() => {
    if (phase !== "reveal") return;
    const t = window.setTimeout(() => setSorted(true), 380);
    return () => window.clearTimeout(t);
  }, [phase]);

  const lock = useCallback(() => {
    if (phase !== "guess" || !touched) return;
    const g = scoreGuess(r, value, performance.now() - askedAt.current, streakOf(guessesRef.current, (x) => x.kept));
    guessesRef.current = [...guessesRef.current, g];
    setGuesses(guessesRef.current);
    setSorted(false);
    setPhase("reveal");
    if (g.tier === "perfect") sfx.sparkle();
  }, [phase, touched, r, value]);

  const next = useCallback(() => {
    if (phase !== "reveal") return;
    if (index + 1 < ROUNDS) {
      setPhase("show");
      setTouched(false);
      setSorted(false);
      setValue(50);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = guessesRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [phase, index, onFinish]);

  const set = (v: number) => {
    const c = Math.max(0, Math.min(100, Math.round(v)));
    setTouched(true);
    setValue(c);
    const t = performance.now();
    if (t - lastSlide.current > 40) {
      lastSlide.current = t;
      sfx.slide(c / 100);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "guess") {
        // On the slider itself the browser moves it.
        if ((e.target as HTMLElement | null)?.tagName !== "INPUT") {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") set(value + (e.shiftKey ? 10 : 1));
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(value - (e.shiftKey ? 10 : 1));
        }
        if (e.key === "Enter") lock();
      } else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "reveal" ? guesses[index] : undefined;
  const truth = exactShare(r);
  const others = r.colours === 3 ? "gold and teal" : "gold";

  // In a jar that is taller than wide the field stands on end. Its rows move apart until it is full; the dots keep their size.
  const tall = field.h > field.w;
  const spread = field.w ? Math.max(1, (Math.min(field.w, field.h) / Math.max(field.w, field.h)) * ((VIEW_W + 4) / VIEW_H)) : 1;
  const at = (x: number, y: number) => (tall ? { x: y * spread, y: x } : { x, y: y * spread });
  // Every other line sits a little to the side, so the sweets look poured in and not laid out in rows.
  const [cols, rows] = gridFor(r.dots.length);
  const nudge = (VIEW_H - 8) / rows / 4;
  const poured = (x: number, y: number) => at(x, y + (Math.floor(((x - 4) * cols) / (VIEW_W - 8)) % 2 ? nudge : -nudge));
  const bar = (from: number, share: number) => {
    const { x, y } = at(BAR.at + BAR.len * from, BAR.mid);
    return tall ? { x: x - BAR.thick / 2, y, width: BAR.thick, height: BAR.len * share } : { x, y: y - BAR.thick / 2, width: BAR.len * share, height: BAR.thick };
  };
  const you = at(BAR.at + (BAR.len * (res?.guess ?? 0)) / 100, BAR.mid);

  let prompt: ReactNode;
  if (res)
    prompt = res.points > 0 ? <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} /> : <PointsLine points={0} parts={[]} multiplier={1} missText="+0 · way off" />;
  else if (phase === "show") prompt = r.violetScale !== 1 ? "Count, not area" : r.colours === 3 ? "Three colours now" : "Take it in…";
  else
    prompt = (
      <span>
        What % is <span className={s.violet}>violet</span>?
      </span>
    );

  return (
    <div className={ui.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(guesses)}
        timer={phase === "show" ? { key: `s${index}`, ms: r.showMs, tone: "accent" } : null}
      />
      <div className={ui.split}>
        <div className={`${k.stage} ${ui.board} ${s.board}`} data-testid="blend-stage" data-phase={phase} data-percent={truth.toFixed(1)} data-tier={res?.tier}>
          <Jar />
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <div ref={fieldRef} className={s.field}>
            <svg viewBox={tall ? `0 -2 ${VIEW_H * spread} ${VIEW_W + 4}` : `-2 0 ${VIEW_W + 4} ${VIEW_H * spread}`} className={ui.svg} key={index} aria-hidden data-sorted={sorted || undefined}>
              <defs>
                {(Object.keys(LIT) as Colour[]).map((c) => (
                  <radialGradient key={c} id={`${id}-${c}`} cx="0.35" cy="0.3" r="0.8">
                    <stop offset="0" stopColor={LIT[c][0]} />
                    <stop offset="0.42" stopColor={COLOUR_HEX[c]} />
                    <stop offset="1" stopColor={LIT[c][1]} />
                  </radialGradient>
                ))}
              </defs>
              {r.dots.map((d, i) => {
                const q = sorted ? at(layout[i]!.x, layout[i]!.y) : poured(d.x, d.y);
                return (
                  <g key={i} className={s.dot} style={{ transform: `translate(${q.x}px, ${q.y}px) scale(${sorted ? Math.min(1, 3.1 / d.r) : 1})`, transitionDelay: sorted ? `${(i % 23) * 12}ms` : "0ms", animationDelay: `${(i % 17) * 14}ms` }}>
                    <circle r={d.r} fill={`url(#${id}-${d.c})`} />
                    <ellipse cx={-d.r * 0.32} cy={-d.r * 0.42} rx={d.r * 0.27} ry={d.r * 0.16} transform={`rotate(-34 ${-d.r * 0.32} ${-d.r * 0.42})`} />
                  </g>
                );
              })}
              {res && sorted && (
                <g className={s.result}>
                  <rect {...bar(0, 1)} rx={BAR.thick / 2} fill={COLOUR_HEX.gold} />
                  {r.colours === 3 && <rect {...bar(truth / 100, r.dots.filter((d) => d.c === "teal").length / r.dots.length)} fill={COLOUR_HEX.teal} />}
                  <rect {...bar(0, truth / 100)} rx={BAR.thick / 2} fill={COLOUR_HEX.violet} />
                  <rect {...bar(0, 1)} rx={BAR.thick / 2} className={s.edge} />
                  <circle cx={you.x} cy={you.y} r={3.9} className={s.mark} />
                  <circle cx={you.x} cy={you.y} r={1.5} className={s.markDot} />
                </g>
              )}
            </svg>
          </div>
          {phase === "guess" && (
            <span className={s.gone}>
              Gone!
              <small>
                {r.dots.length} dots, violet against {others}
              </small>
            </span>
          )}
        </div>

        <div className={ui.side}>
          <div className={`${ui.dock} ${s.dock}`}>
            {res ? (
              <Compare tone={TONE[res.tier]} you={res.guess} truth={truth.toFixed(1).replace(/\.0$/, "")} unit="%" truthLabel="Violet" />
            ) : (
              <Setter
                value={value}
                unit="%"
                at={value}
                min={0}
                max={100}
                onAt={set}
                onStep={(d) => set(value + d)}
                label="Violet share in percent"
                less="One less"
                more="One more"
                marks={[25, 50, 75].map((n) => ({ at: n / 100, text: `${n}%` }))}
                idle={!touched}
                disabled={phase !== "guess"}
                testId="blend-value"
                sliderTestId="blend-slider"
              />
            )}
          </div>
          {res ? (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < ROUNDS ? "Next field" : "See results"} →
            </button>
          ) : (
            <button type="button" className={k.next} onClick={lock} disabled={phase !== "guess" || !touched}>
              {touched ? `Lock in ${value}%` : phase === "show" ? "How much is violet?" : "Slide to guess"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
