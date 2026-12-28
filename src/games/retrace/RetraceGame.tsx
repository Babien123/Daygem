"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle } from "@/games/pairs/toys";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Attempt, createLevels, failedAttempt, LENGTHS, LIVES, scoreAttempt } from "./logic";
import s from "./Retrace.module.css";

type Phase = "intro" | "watch" | "hold" | "fade" | "draw" | "done" | "fail" | "over";

const INTRO_MS = 900;
const FADE_MS = 420;
const DONE_MS = 1250;
const FAIL_MS = 2100;
const OVER_MS = 1500;
const PAD = 12;

interface Point {
  x: number;
  y: number;
}

/** A neon tube through the points: glow, glass and a white-hot core. With `ms`, each new stretch lights up from its start. */
function Neon({ pts, tone = "pink", ms }: { pts: Point[]; tone?: "pink" | "good" | "answer"; ms?: number }) {
  return (
    <g className={s.neon} data-tone={tone}>
      {["glow", "glass", "core"].map((layer) => (
        <g key={layer} className={s[layer]}>
          {pts.slice(1).map((b, i) => (
            <line key={i} x1={pts[i]!.x} y1={pts[i]!.y} x2={b.x} y2={b.y} pathLength={1} className={ms ? s.seg : undefined} style={ms ? { animationDuration: `${ms}ms` } : undefined} />
          ))}
        </g>
      ))}
    </g>
  );
}

export function RetraceGame({ seed, onFinish }: GameViewProps) {
  const levels = useMemo(() => createLevels(seed), [seed]);
  const [li, setLi] = useState(0);
  const [ti, setTi] = useState(0);
  const level = levels[Math.min(li, levels.length - 1)]![ti]!;
  const { size, path } = level;
  const [phase, setPhase] = useState<Phase>("intro");
  const phaseRef = useRef<Phase>("intro");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [shown, setShown] = useState(0);
  const [drawn, setDrawn] = useState<number[]>([]);
  const drawnRef = useRef<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);
  const lastPt = useRef<Point | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const attemptsRef = useRef<Attempt[]>([]);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const drawStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts(4);

  const step = 100 - 2 * PAD;
  const at = useCallback((i: number) => ({ x: PAD + (i % size) * (step / (size - 1)), y: PAD + Math.floor(i / size) * (step / (size - 1)) }), [size, step]);
  const hitR = (step / (size - 1)) * 0.42;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const record = (a: Attempt) => {
    attemptsRef.current = [...attemptsRef.current, a];
    setAttempts(attemptsRef.current);
  };

  // The timed parts: level card, the path drawing itself, hold, fade, result.
  useEffect(() => {
    let ms = 0;
    let next: () => void = () => {};
    if (phase === "intro") {
      ms = INTRO_MS;
      next = () => {
        setShown(1);
        sfx.pad(0);
        go("watch");
      };
    } else if (phase === "watch") {
      ms = level.stepMs;
      next = () => {
        if (shown < path.length) {
          sfx.pad(shown);
          setShown(shown + 1);
        } else go("hold");
      };
    } else if (phase === "hold") {
      ms = level.holdMs;
      next = () => {
        sfx.whoosh();
        go("fade");
      };
    } else if (phase === "fade") {
      ms = FADE_MS;
      next = () => {
        drawStart.current = 0;
        go("draw");
      };
    } else if (phase === "done" || phase === "fail") {
      ms = phase === "done" ? DONE_MS : FAIL_MS;
      next = () => {
        const nextLi = phase === "done" ? li + 1 : li;
        if (livesRef.current <= 0 || nextLi >= levels.length) return go("over");
        drawnRef.current = [];
        setDrawn([]);
        setWrong(null);
        setShown(0);
        setLi(nextLi);
        setTi(phase === "done" ? 0 : Math.min(ti + 1, levels[nextLi]!.length - 1));
        go("intro");
      };
    } else if (phase === "over") {
      ms = OVER_MS;
      next = () => {
        if (finished.current) return;
        finished.current = true;
        const all = attemptsRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      };
    } else return;
    const id = window.setTimeout(next, ms);
    return () => window.clearTimeout(id);
  }, [phase, shown, path.length, level, li, ti, levels, onFinish]);

  const hit = useCallback(
    (dot: number) => {
      if (phaseRef.current !== "draw") return;
      const cur = drawnRef.current;
      if (cur.includes(dot)) return;
      // Before the first dot, only the start counts; stray touches elsewhere are ignored.
      if (cur.length === 0 && dot !== path[0]) return;
      if (cur.length === 0) drawStart.current = performance.now();
      if (dot !== path[cur.length]) {
        setWrong(dot);
        setPointer(null);
        livesRef.current -= 1;
        setLives(livesRef.current);
        record(failedAttempt(path.length, cur.length));
        go("fail");
        return;
      }
      const nextDrawn = [...cur, dot];
      drawnRef.current = nextDrawn;
      setDrawn(nextDrawn);
      sfx.pad(nextDrawn.length - 1);
      if (nextDrawn.length === path.length) {
        setPointer(null);
        const streak = streakOf(attemptsRef.current, (a) => a.clean);
        record(scoreAttempt(path.length, performance.now() - drawStart.current, streak));
        burst({ ...at(dot), tone: "great", sparks: 18, spread: 130 });
        go("done");
      }
    },
    [path, at, burst],
  );

  const toBoard = (e: RPointerEvent) => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const probe = (p: Point) => {
    for (let i = 0; i < size * size; i++) {
      const d = at(i);
      if (Math.hypot(d.x - p.x, d.y - p.y) <= hitR) {
        hit(i);
        return;
      }
    }
  };
  /** Check every point along the move, so a quick swipe can't skip a dot. */
  const sweep = (from: Point | null, to: Point) => {
    if (!from) return probe(to);
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
    for (let i = 1; i <= n && phaseRef.current === "draw"; i++) probe({ x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n });
  };
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "draw") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = toBoard(e);
    lastPt.current = p;
    probe(p);
    if (phaseRef.current === "draw") setPointer(p);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!lastPt.current || phaseRef.current !== "draw") return;
    const p = toBoard(e);
    sweep(lastPt.current, p);
    lastPt.current = p;
    if (phaseRef.current === "draw") setPointer(p);
  };
  const onUp = () => {
    lastPt.current = null;
    setPointer(null);
  };

  const score = sumPoints(attempts);
  const last = attempts[attempts.length - 1];
  const len = path.length;

  const watching = phase === "watch" || phase === "hold" || phase === "fade";
  const ended = phase === "fail" || phase === "over";
  const visible = phase === "watch" ? path.slice(0, shown) : watching ? path : ended ? path : drawn;
  const pointsOf = (dots: readonly number[]) => dots.map(at);
  const tail = drawn.length ? at(drawn[drawn.length - 1]!) : null;

  let prompt = "Redraw the path";
  if (phase === "intro") prompt = `${len} dots`;
  else if (watching) prompt = "Watch the path";
  else if (phase === "done") prompt = "Spot on";
  else if (phase === "fail") prompt = livesRef.current > 0 ? "Off the path" : "Out of lives";
  else if (phase === "over") prompt = livesRef.current > 0 ? "Every path traced!" : "Game over";

  return (
    <div className={s.game} data-testid="retrace" data-phase={phase} data-path={path.join(",")} data-size={size}>
      <GameHud round={li + 1} label="Level" prompt={prompt} score={score} lives={{ left: lives, total: LIVES }} />
      <div className={k.duo}>
        <div className={k.fit}>
          <div
            ref={boardRef}
            className={`${k.stage} ${s.board}`}
            data-phase={phase}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <svg key={`b${li}-${ti}`} viewBox="0 0 100 100" className={s.svg} aria-hidden>
              <defs>
                {/* One bead per state: a light spot up to the left, deep below. */}
                {Object.entries({ idle: ["#c9b2ff", "#7c48e6", "#41189f"], on: ["#ffa9dc", "#ff4fb0", "#b0106f"], good: ["#8aefb6", "#2cc47c", "#077045"], answer: ["#ffc85a", "#ffb52e", "#b85c04"], wrong: ["#ffa3af", "#f0304f", "#8f0d2a"] }).map(([id, [hi, mid, lo]]) => (
                  <radialGradient key={id} id={`rt-${id}`} cx="0.35" cy="0.28" r="0.85">
                    <stop offset="0" stopColor={hi} />
                    <stop offset="0.42" stopColor={mid} />
                    <stop offset="1" stopColor={lo} />
                  </radialGradient>
                ))}
              </defs>
              {/* The holes the beads sit in. */}
              {Array.from({ length: size * size }, (_, i) => (
                <circle key={i} cx={at(i).x} cy={at(i).y + 0.7} r="4.3" className={s.hole} />
              ))}
              {/* The path being shown, stretch by stretch. */}
              {watching && (
                <g className={s.shown} data-fade={phase === "fade" || undefined}>
                  <Neon pts={pointsOf(visible)} ms={level.stepMs * 0.85} />
                </g>
              )}
              {/* What you have drawn. */}
              {(phase === "draw" || phase === "done") && <Neon pts={pointsOf(drawn)} tone={phase === "done" ? "good" : "pink"} />}
              {phase === "draw" && tail && pointer && <line x1={tail.x} y1={tail.y} x2={pointer.x} y2={pointer.y} className={s.band} />}
              {/* After a miss: the real path, and how far you got. */}
              {ended && (
                <>
                  <Neon pts={pointsOf(path)} tone="answer" />
                  <Neon pts={pointsOf(drawn)} />
                  {wrong !== null && tail && <line x1={tail.x} y1={tail.y} x2={at(wrong).x} y2={at(wrong).y} className={s.wrongLine} />}
                </>
              )}
              {Array.from({ length: size * size }, (_, i) => {
                const p = at(i);
                const order = visible.indexOf(i);
                const state =
                  i === wrong && ended
                    ? "wrong"
                    : phase === "draw" && drawn.length === 0 && i === path[0]
                      ? "start"
                      : order >= 0 && phase !== "fade"
                        ? ended && !drawn.includes(i)
                          ? "answer"
                          : phase === "done"
                            ? "good"
                            : "on"
                        : undefined;
                return (
                  <g key={i} transform={`translate(${p.x} ${p.y})`}>
                    <g className={s.bead} data-state={state} data-head={(phase === "watch" && order === visible.length - 1 && order >= 0) || undefined} style={{ "--d": `${(Math.floor(i / size) + (i % size)) * 35}ms`, "--o": `${Math.max(0, order) * 40}ms` } as CSSProperties}>
                      {state === "start" && <circle r="6.6" className={s.beacon} />}
                      <circle r="3.5" fill={`url(#rt-${state === "start" ? "on" : (state ?? "idle")})`} />
                      <ellipse cx="-1.1" cy="-1.5" rx="1.15" ry="0.7" transform="rotate(-32 -1.1 -1.5)" fill="#fff" opacity="0.9" />
                    </g>
                  </g>
                );
              })}
            </svg>
            {Array.from({ length: size * size }, (_, i) => (
              <button
                key={i}
                type="button"
                className={s.dot}
                style={{ left: `${at(i).x}%`, top: `${at(i).y}%` }}
                data-dot={i}
                tabIndex={phase === "draw" ? 0 : -1}
                disabled={phase !== "draw"}
                aria-label={`Dot ${i + 1}`}
                onClick={(e) => {
                  // Pointer taps are handled by the board; this is for the keyboard.
                  if (e.detail === 0) hit(i);
                }}
              />
            ))}
            <Bursts bursts={bursts} />
            {phase === "intro" && (
              <BigTitle key={`i${li}-${ti}`} ms={INTRO_MS} sub={li === 4 && ti === 0 ? "Paths can cross now" : ti > 0 ? "New path" : `Level ${li + 1}`}>
                {len} dots
              </BigTitle>
            )}
          </div>
        </div>
        <div className={`${s.side} ${beside.large}`}>
          {/* One bead for every dot on the path: how far it has come. */}
          <div className={s.count} aria-hidden>
            {path.map((_, n) => (
              <span key={n} data-on={n < (watching ? visible.length : drawn.length) || undefined} data-tone={phase === "done" ? "good" : undefined} />
            ))}
          </div>
          <div className={k.foot} aria-live="polite">
            {phase === "done" && last ? (
              <PointsLine points={last.points} parts={[`${last.base} path`, `${last.speed} speed`]} multiplier={last.multiplier} />
            ) : phase === "fail" ? (
              <Miss>{livesRef.current > 0 ? `Wrong dot. ${livesRef.current} ${livesRef.current === 1 ? "life" : "lives"} left, here's a new path.` : "Wrong dot. That was your last life."}</Miss>
            ) : (
              <p className={`${k.hint} ${beside.hint}`}>
                {phase === "draw"
                  ? drawn.length === 0
                    ? "Start at the glowing dot. Drag, or tap dot by dot."
                    : `${drawn.length} of ${len}`
                  : phase === "over"
                    ? `${attempts.filter((a) => a.clean).length} of ${LENGTHS.length} levels`
                    : "Remember the shape"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
