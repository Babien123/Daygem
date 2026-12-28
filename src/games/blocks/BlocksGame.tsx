"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { A, Cube, CubePaint, cubesOf, cubeStyles, P, Plate, Shade } from "./Cubes";
import { type Answer, createRounds, type Heights, rotate, ROUND_MS_BY, ROUNDS, scoreAnswer } from "./logic";
import s from "./Blocks.module.css";

/** How far each floor lifts off the one below when the answer is shown, in drawing units. */
const LIFT = A * 1.15;

/** The stack. When the answer is out its floors lift apart, each with its own count, so the hidden cubes show too. */
function Pile({ heights, tone, open, turned }: { heights: Heights; tone: "idle" | "right" | "wrong"; open: boolean; turned: boolean }) {
  const n = heights.length;
  const cubes = useMemo(() => cubesOf(heights), [heights]);
  const maxH = Math.max(...heights.flat());
  const floors = Array.from({ length: maxH }, (_, z) => heights.flat().filter((v) => v > z).length);
  // The same frame for every stack of a size, so they don't change scale from round to round.
  const top = Math.max(3, maxH);
  const [x0, w] = [-(n + 0.5) * A - 4, 2 * (n + 0.5) * A + 8];
  const [y0, y1] = [-(top - 0.55) * A - 6, (n + 0.32) * A + 24];
  const h = y1 - y0;
  // Opened up it is taller, and wider with the counts beside it: it steps back until it fits again.
  const tall = Math.max(0, (maxH - 1) * LIFT - (top - maxH) * A);
  const back = open ? Math.min(h / (h + tall), w / 2 / ((n + 0.6) * A + 20)) : 1;
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className={`${s.pile} ${tone === "right" ? cubeStyles.good : cubeStyles.hero}`} data-open={open || undefined} data-turned={turned || undefined} role="img" aria-label="A stack of cubes">
      <CubePaint id="blk" />
      <g className={s.whole} style={{ transform: `scale(${back.toFixed(3)})`, transformOrigin: `0px ${y1.toFixed(0)}px` }}>
        <Plate n={n} />
        <Shade h={heights} />
        {cubes.map(([x, y, z]) => (
          <g key={`${x}-${y}-${z}`} className={s.floor} style={{ transform: open ? `translateY(${(-z * LIFT).toFixed(1)}px)` : "none", transitionDelay: `${z * 70}ms` }}>
            <Cube x={x} y={y} z={z} id="blk" className={s.cube} style={{ animationDelay: `${(x + y) * 40 + z * 70}ms` }} />
          </g>
        ))}
        {open &&
          floors.map((count, z) => {
            const [cx, cy] = P(n + 0.3, -0.3, z + 0.5);
            return (
              <g key={z} transform={`translate(${cx} ${(cy - z * LIFT).toFixed(1)})`}>
                <g className={s.count} style={{ animationDelay: `${360 + z * 130}ms` }}>
                  <rect x="-15" y="-11.5" width="30" height="23" rx="9" />
                  <text>{count}</text>
                </g>
              </g>
            );
          })}
      </g>
    </svg>
  );
}

export function BlocksGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = ROUND_MS_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [typed, setTyped] = useState("");
  const [turns, setTurns] = useState(0);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const view = useMemo(() => {
    let h = r.heights;
    for (let k = 0; k < turns % 4; k++) h = rotate(h);
    return h;
  }, [r, turns]);

  const submit = useCallback(
    (value: string) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, value === "" ? null : Number(value), performance.now() - shownAt.current, streakOf(resultsRef.current, (x) => x.right), ROUND_MS);
      resultsRef.current = [...resultsRef.current, a];
      setResults(resultsRef.current);
      setPhase("reveal");
      if (a.right) burst({ x: 50, y: 50, tone: a.multiplier >= 1.3 ? "great" : "good", sparks: 16, spread: 120 });
    },
    [phase, r, ROUND_MS, burst],
  );

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    setTyped("");
    setTurns(0);
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => submit(typed), ROUND_MS - (performance.now() - shownAt.current));
    return () => window.clearTimeout(id);
  }, [phase, submit, typed, ROUND_MS]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const key = (k: string) => {
    if (phase !== "ask") return;
    if (k === "⌫") return setTyped((t) => t.slice(0, -1));
    if (k === "✓") return typed && submit(typed);
    setTyped((t) => (t.length >= 2 ? t : (t + k).replace(/^0+(?=\d)/, "")));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") return next();
      if (/^[0-9]$/.test(e.key)) key(e.key);
      if (e.key === "Backspace") key("⌫");
      if (e.key === "Enter") key("✓");
      if (e.key === "r" || e.key === "R") turn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const turn = () => {
    sfx.flip();
    setTurns((t) => t + 1);
  };

  const res = phase === "reveal" ? results[index] : undefined;
  const tone = res ? (res.right ? "right" : "wrong") : "idle";
  const columns = r.heights.flat();
  const floors = Array.from({ length: Math.max(...columns) }, (_, z) => columns.filter((h) => h > z).length);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Stack"
        prompt={
          res ? (
            <PointsLine points={res.points} parts={res.right ? ["150 exact", `${res.speed} speed`] : res.off === 1 ? ["50 off by one"] : []} multiplier={res.multiplier} missText={`It was ${r.total}`} />
          ) : (
            "How many cubes?"
          )
        }
        score={sumPoints(results)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-testid="blocks-stage" data-total={r.total} data-phase={phase} data-tone={tone}>
          <Pile key={`${index}-${turns}`} heights={view} tone={tone} open={phase === "reveal"} turned={turns > 0} />
          <span className={s.answer} data-tone={tone} data-typed={typed || undefined}>
            {res ? r.total : typed ? `${typed}?` : "?"}
          </span>
          <button type="button" className={s.turn} onClick={turn} aria-label="Turn the view">
            <span aria-hidden>↻</span> Turn
          </button>
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          {phase === "ask" ? (
            <div className={s.pad}>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((d) => (
                <button key={d} type="button" className={`${k.tile} ${s.key}`} data-k={d} onClick={() => key(d)} aria-label={d === "⌫" ? "Delete" : d === "✓" ? "Submit" : d} disabled={d === "✓" && !typed}>
                  {d}
                </button>
              ))}
            </div>
          ) : (
            <>
              <p className={s.sum}>
                <span className={s.floors} aria-label={`${floors.join(" plus ")} is ${r.total}`}>
                  {floors.map((f, z) => (
                    <span key={z} style={{ "--i": z } as CSSProperties}>
                      {f}
                    </span>
                  ))}
                  <span>
                    <b data-tone={tone}>{r.total}</b>
                  </span>
                </span>
                <span>{res?.given == null ? "No answer in time." : res.right ? "Exactly right." : `You said ${res.given}.`}</span>
              </p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next stack" : "See results"} →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
