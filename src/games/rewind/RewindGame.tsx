"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Attempt, createRoutes, type Dir, failedRewind, LENGTHS, LIVES, rewindOf, scoreRewind, SIZE, TAPELESS_FROM } from "./logic";
import s from "./Rewind.module.css";

type Phase = "intro" | "watch" | "cue" | "input" | "done" | "fail" | "over";
const INTRO_MS = 1000;
const CUE_MS = 650;
const DONE_MS = 1300;
const FAIL_MS = 2300;
const OVER_MS = 1500;
const ARROW: Record<Dir, string> = { up: "↑", down: "↓", left: "←", right: "→" };
const PAD: Dir[] = ["left", "up", "down", "right"];

function Arrow({ dir }: { dir: Dir }) {
  const rot = { up: 0, right: 90, down: 180, left: 270 }[dir];
  return (
    <svg viewBox="0 0 24 24" className={s.arrow} style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
      <path d="M12 4 L19 12 H14.5 V20 H9.5 V12 H5 Z" fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function RewindGame({ seed, onFinish }: GameViewProps) {
  const routes = useMemo(() => createRoutes(seed), [seed]);
  const [li, setLi] = useState(0);
  const [ti, setTi] = useState(0);
  const route = routes[Math.min(li, routes.length - 1)]![ti]!;
  const answer = useMemo(() => rewindOf(route.moves), [route]);
  const len = route.moves.length;
  const [phase, setPhase] = useState<Phase>("intro");
  const phaseRef = useRef<Phase>("intro");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [hop, setHop] = useState(0);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const [entered, setEntered] = useState<Dir[]>([]);
  const [wrong, setWrong] = useState<Dir | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const attemptsRef = useRef<Attempt[]>([]);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const inputStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const record = (a: Attempt) => {
    attemptsRef.current = [...attemptsRef.current, a];
    setAttempts(attemptsRef.current);
  };

  useEffect(() => {
    let ms = 0;
    let next: () => void = () => {};
    if (phase === "intro") {
      ms = INTRO_MS;
      next = () => {
        setHop(0);
        go("watch");
      };
    } else if (phase === "watch") {
      ms = hop === 0 ? 500 : route.hopMs;
      next = () => {
        if (hop < len) {
          sfx.jump(hop % 2 === 1);
          setHop(hop + 1);
        } else go("cue");
      };
    } else if (phase === "cue") {
      ms = CUE_MS;
      next = () => {
        inputStart.current = performance.now();
        go("input");
      };
    } else if (phase === "done" || phase === "fail") {
      ms = phase === "done" ? DONE_MS : FAIL_MS;
      next = () => {
        const nextLi = phase === "done" ? li + 1 : li;
        if (livesRef.current <= 0 || nextLi >= routes.length) return go("over");
        progressRef.current = 0;
        setProgress(0);
        setEntered([]);
        setWrong(null);
        setHop(0);
        setLi(nextLi);
        setTi(phase === "done" ? 0 : Math.min(ti + 1, routes[nextLi]!.length - 1));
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
  }, [phase, hop, len, route.hopMs, li, ti, routes, onFinish]);

  const press = useCallback(
    (d: Dir) => {
      if (phaseRef.current !== "input") return;
      const k = progressRef.current;
      setEntered((e) => [...e, d]);
      if (d !== answer[k]) {
        setWrong(d);
        livesRef.current -= 1;
        setLives(livesRef.current);
        record(failedRewind(len, k));
        go("fail");
        return;
      }
      progressRef.current = k + 1;
      setProgress(k + 1);
      sfx.pad(len - 1 - k);
      if (k + 1 === len) {
        record(scoreRewind(len, performance.now() - inputStart.current, streakOf(attemptsRef.current, (a) => a.clean)));
        go("done");
      }
    },
    [answer, len],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
      const d = map[e.key];
      if (!d || phaseRef.current !== "input") return;
      e.preventDefault();
      if (!e.repeat) press(d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "input") return;
    swipeFrom.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const score = sumPoints(attempts);
  const last = attempts[attempts.length - 1];
  const at = phase === "intro" ? 0 : phase === "watch" ? hop : phase === "cue" ? len : len - progress;
  const [tr, tc] = route.cells[Math.max(0, Math.min(len, at))]!;
  const [hr, hc] = route.start;
  const cellPct = 100 / SIZE;
  const center = (r: number, c: number) => ({ x: (c + 0.5) * cellPct, y: (r + 0.5) * cellPct });
  const showRoute = phase === "fail" || (phase === "over" && last && !last.clean);
  const tapeVisible = route.tape && (phase === "watch" || phase === "cue");

  let prompt = "Rewind it home";
  if (phase === "intro") prompt = `${len} hops`;
  else if (phase === "watch") prompt = "Watch the hops";
  else if (phase === "cue") prompt = "Now rewind!";
  else if (phase === "done") prompt = "Home!";
  else if (phase === "fail") prompt = "Wrong way";
  else if (phase === "over") prompt = livesRef.current > 0 ? "Every route rewound!" : "Game over";

  return (
    <div className={s.game} data-testid="rewind" data-phase={phase} data-answer={answer.join(",")} data-level={li}>
      <GameHud round={li + 1} label="Level" prompt={prompt} score={score} timer={null} />
      <div className={s.lives} aria-label={`${lives} of ${LIVES} lives left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} data-on={k < lives || undefined} />
        ))}
      </div>

      <div className={s.stage} data-phase={phase}>
        <div className={s.board} key={`b${li}-${ti}`} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (swipeFrom.current = null)}>
          {Array.from({ length: SIZE * SIZE }, (_, i) => (
            <span key={i} className={s.cell} style={{ "--d": `${(Math.floor(i / SIZE) + (i % SIZE)) * 30}ms` } as CSSProperties} />
          ))}
          <span className={s.home} style={{ left: `${center(hr, hc).x}%`, top: `${center(hr, hc).y}%` }} data-lit={phase === "done" || undefined} aria-hidden>
            <svg viewBox="0 0 24 24">
              <path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </span>
          {showRoute && (
            <svg viewBox="0 0 100 100" className={s.route} aria-hidden>
              <polyline points={route.cells.map(([r, c]) => `${center(r, c).x},${center(r, c).y}`).join(" ")} />
            </svg>
          )}
          <span
            className={s.token}
            style={{ left: `${center(tr, tc).x}%`, top: `${center(tr, tc).y}%`, "--hop": `${Math.min(route.hopMs, 420)}ms` } as CSSProperties}
            data-bump={phase === "fail" ? wrong ?? undefined : undefined}
            data-rewinding={phase === "input" || phase === "done" || undefined}
            aria-hidden
          >
            <span key={`${phase === "watch" ? "w" : "r"}${at}`} className={s.gem}>
              <svg viewBox="0 0 40 40">
                <defs>
                  <linearGradient id="rewind-gem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#f1d4fa" />
                    <stop offset="1" stopColor="#a66bc0" />
                  </linearGradient>
                </defs>
                <path d="M20 4 L34 15 L20 36 L6 15 Z" fill="url(#rewind-gem)" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" />
                <path d="M6 15 H34 M13 15 L20 36 L27 15 M13 15 L20 4 L27 15" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" strokeLinejoin="round" />
              </svg>
            </span>
          </span>
          {phase === "intro" && (
            <div className={s.overlay} key={`i${li}-${ti}`}>
              <span className={s.eyebrow}>{ti > 0 ? "New route" : `Level ${li + 1}`}</span>
              <span className={s.big}>{len} hops</span>
              {li === TAPELESS_FROM && ti === 0 && <span className={s.sub}>No arrow tape from now on</span>}
            </div>
          )}
          {phase === "cue" && (
            <div className={s.cue} aria-hidden>
              <svg viewBox="0 0 24 24">
                <path d="M11 6 L3 12 L11 18 Z M20 6 L12 12 L20 18 Z" fill="currentColor" />
              </svg>
            </div>
          )}
        </div>
      </div>

      <div className={s.tape} aria-hidden data-mode={tapeVisible ? "watch" : "input"}>
        {tapeVisible
          ? route.moves.slice(0, phase === "watch" ? hop : len).map((m, k) => (
              <span key={k} className={s.slot} data-on>
                <Arrow dir={m} />
              </span>
            ))
          : phase === "input" || phase === "done" || phase === "fail"
            ? Array.from({ length: len }, (_, k) => {
                const e = entered[k];
                const state = e === undefined ? undefined : phase === "fail" && k === entered.length - 1 ? "wrong" : "ok";
                return (
                  <span key={k} className={s.slot} data-state={state}>
                    {e ? <Arrow dir={e} /> : null}
                    {phase === "fail" && k === entered.length - 1 && (
                      <span className={s.should}>
                        <Arrow dir={answer[k]!} />
                      </span>
                    )}
                  </span>
                );
              })
            : null}
        {!tapeVisible && phase === "watch" && <span className={s.tapeHint}>Watch the token</span>}
      </div>

      <div className={s.footer} aria-live="polite">
        {phase === "done" && last ? (
          <PointsLine points={last.points} parts={[`${last.base} route`, `${last.speed} speed`]} multiplier={last.multiplier} />
        ) : phase === "fail" ? (
          <span className={s.bad}>
            <MissSound />
            {`The way back was ${ARROW[answer[progress]!]}. ${livesRef.current > 0 ? `${livesRef.current} ${livesRef.current === 1 ? "life" : "lives"} left.` : "No lives left."}`}
          </span>
        ) : (
          <span className={s.hint}>{phase === "input" ? `Last hop first, reversed · ${progress} of ${len}` : phase === "over" ? `${attempts.filter((a) => a.clean).length} of ${LENGTHS.length} levels` : "Remember every hop"}</span>
        )}
      </div>

      <div className={s.pad}>
        {PAD.map((d) => (
          <button
            key={d}
            type="button"
            className={s.key}
            data-dir={d}
            data-testid={`rewind-${d}`}
            disabled={phase !== "input"}
            data-hint={(phase === "fail" && answer[progress] === d) || undefined}
            data-bad={(phase === "fail" && wrong === d) || undefined}
            onPointerDown={(e) => {
              e.preventDefault();
              press(d);
            }}
            onClick={(e) => {
              if (e.detail === 0) press(d);
            }}
            aria-label={d}
          >
            <Arrow dir={d} />
          </button>
        ))}
      </div>
    </div>
  );
}
