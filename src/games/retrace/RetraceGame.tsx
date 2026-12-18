"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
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
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const attemptsRef = useRef<Attempt[]>([]);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const drawStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);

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
        go("done");
      }
    },
    [path],
  );

  const toBoard = (e: RPointerEvent) => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const probe = (p: { x: number; y: number }) => {
    for (let i = 0; i < size * size; i++) {
      const d = at(i);
      if (Math.hypot(d.x - p.x, d.y - p.y) <= hitR) {
        hit(i);
        return;
      }
    }
  };
  /** Check every point along the move, so a quick swipe can't skip a dot. */
  const sweep = (from: { x: number; y: number } | null, to: { x: number; y: number }) => {
    if (!from) return probe(to);
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
    for (let k = 1; k <= n && phaseRef.current === "draw"; k++) probe({ x: from.x + ((to.x - from.x) * k) / n, y: from.y + ((to.y - from.y) * k) / n });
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
  const visible = phase === "watch" ? path.slice(0, shown) : watching ? path : phase === "fail" || phase === "over" ? path : drawn;
  const lineOf = (pts: readonly number[]) => pts.map((d) => `${at(d).x},${at(d).y}`).join(" ");
  const tail = drawn.length ? at(drawn[drawn.length - 1]!) : null;

  let prompt = "Redraw the path";
  if (phase === "intro") prompt = `${len} dots`;
  else if (watching) prompt = "Watch the path";
  else if (phase === "done") prompt = "Spot on";
  else if (phase === "fail") prompt = livesRef.current > 0 ? "Off the path" : "Out of lives";
  else if (phase === "over") prompt = livesRef.current > 0 ? "Every path traced!" : "Game over";

  return (
    <div className={s.game} data-testid="retrace" data-phase={phase} data-path={path.join(",")} data-size={size}>
      <GameHud round={li + 1} label="Level" prompt={prompt} score={score} timer={null} />
      <div className={s.lives} aria-label={`${lives} of ${LIVES} lives left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} data-on={k < lives || undefined} />
        ))}
      </div>

      <div className={s.stage} data-phase={phase}>
        <div
          ref={boardRef}
          className={s.board}
          data-phase={phase}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          key={`b${li}-${ti}`}
        >
          <svg viewBox="0 0 100 100" className={s.svg} aria-hidden>
            <defs>
              <linearGradient id="retrace-ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
                <stop offset="0" stopColor="#e3b5f0" />
                <stop offset="1" stopColor="#a98bff" />
              </linearGradient>
            </defs>
            {/* The path being shown, segment by segment. */}
            {watching && (
              <g className={s.shown} data-fade={phase === "fade" || undefined}>
                <polyline points={lineOf(visible)} className={s.glow} />
                {visible.slice(1).map((d, k) => {
                  const a = at(visible[k]!);
                  const b = at(d);
                  return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} pathLength={1} className={s.seg} style={{ animationDuration: `${level.stepMs * 0.85}ms` }} />;
                })}
              </g>
            )}
            {/* What you've drawn. */}
            {(phase === "draw" || phase === "done") && drawn.length > 1 && (
              <g data-done={phase === "done" || undefined} className={s.mine}>
                <polyline points={lineOf(drawn)} className={s.glow} />
                <polyline points={lineOf(drawn)} className={s.ink} />
              </g>
            )}
            {phase === "draw" && tail && pointer && <line x1={tail.x} y1={tail.y} x2={pointer.x} y2={pointer.y} className={s.band} />}
            {/* After a miss: the real path, and how far you got. */}
            {(phase === "fail" || phase === "over") && (
              <g>
                <polyline points={lineOf(path)} className={s.answer} />
                {drawn.length > 1 && <polyline points={lineOf(drawn)} className={s.ink} />}
                {wrong !== null && drawn.length > 0 && (
                  <line x1={at(drawn[drawn.length - 1]!).x} y1={at(drawn[drawn.length - 1]!).y} x2={at(wrong).x} y2={at(wrong).y} className={s.wrongLine} />
                )}
              </g>
            )}
          </svg>
          {Array.from({ length: size * size }, (_, i) => {
            const p = at(i);
            const order = (watching ? visible : phase === "fail" || phase === "over" ? path : drawn).indexOf(i);
            const isHead = phase === "watch" && i === visible[visible.length - 1];
            const state =
              i === wrong && (phase === "fail" || phase === "over")
                ? "wrong"
                : phase === "draw" && drawn.length === 0 && i === path[0]
                  ? "start"
                  : order >= 0 && (phase !== "fade")
                    ? phase === "fail" || phase === "over"
                      ? drawn.includes(i)
                        ? "on"
                        : "answer"
                      : "on"
                    : undefined;
            return (
              <button
                key={i}
                type="button"
                className={s.dot}
                style={{ left: `${p.x}%`, top: `${p.y}%`, "--d": `${(Math.floor(i / size) + (i % size)) * 35}ms` } as CSSProperties}
                data-state={state}
                data-head={isHead || undefined}
                data-dot={i}
                tabIndex={phase === "draw" ? 0 : -1}
                disabled={phase !== "draw"}
                aria-label={`Dot ${i + 1}`}
                onClick={(e) => {
                  // Pointer taps are handled by the board; this is for the keyboard.
                  if (e.detail === 0) hit(i);
                }}
              >
                <span className={s.core} />
              </button>
            );
          })}
          {phase === "intro" && (
            <div className={s.overlay} key={`i${li}-${ti}`}>
              <span className={s.eyebrow}>{ti > 0 ? "New path" : `Level ${li + 1}`}</span>
              <span className={s.big}>{len} dots</span>
              {li === 4 && ti === 0 && <span className={s.sub}>Paths can cross now</span>}
            </div>
          )}
        </div>
      </div>

      <div className={s.footer} aria-live="polite">
        {phase === "done" && last ? (
          <PointsLine points={last.points} parts={[`${last.base} path`, `${last.speed} speed`]} multiplier={last.multiplier} />
        ) : phase === "fail" ? (
          <span className={s.bad}>
            <MissSound />
            {livesRef.current > 0 ? `Wrong dot. ${livesRef.current} ${livesRef.current === 1 ? "life" : "lives"} left, here's a new path.` : "Wrong dot. That was your last life."}
          </span>
        ) : (
          <span className={s.hint}>
            {phase === "draw"
              ? drawn.length === 0
                ? "Start at the glowing dot. Drag, or tap dot by dot."
                : `${drawn.length} of ${len}`
              : phase === "over"
                ? `${attempts.filter((a) => a.clean).length} of ${LENGTHS.length} levels`
                : "Remember the shape"}
          </span>
        )}
      </div>
    </div>
  );
}
