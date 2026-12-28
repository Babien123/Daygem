"use client";

import { type CSSProperties, type PointerEvent as RPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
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
      <path d="M12 4 L19.5 12 H15 V20 H9 V12 H4.5 Z" fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

/** The house the gem walks home to, standing on its tile. */
const Home = () => (
  <svg viewBox="0 0 100 100" className={toys.keeps} aria-hidden>
    <path d="M22 46 H78 V84 Q78 90 72 90 H28 Q22 90 22 84 Z" fill="#6f0f22" transform="translate(0 6)" />
    <path d="M22 46 H78 V84 Q78 90 72 90 H28 Q22 90 22 84 Z" fill="#ffe7c4" />
    <path d="M22 46 H78 V58 H22 Z" fill="#e8a56a" opacity="0.6" />
    <path d="M50 10 L92 49 Q94 55 87 55 H13 Q6 55 8 49 Z" fill="#8f1230" transform="translate(0 5)" />
    <path d="M50 10 L92 49 Q94 55 87 55 H13 Q6 55 8 49 Z" fill="#ff5470" />
    <path d="M50 10 L64 23 L28 49 H10 Z" fill="#fff" opacity="0.28" />
    <path d="M41 90 V74 Q41 65 50 65 Q59 65 59 74 V90 Z" fill="#ffb01f" className={s.doorway} />
  </svg>
);

/** The ice gem from the cover: a tall kite with five faces. */
const Gem = () => (
  <svg viewBox="0 0 100 110" className={toys.keeps} aria-hidden>
    <path d="M50 3 L88 38 L50 107 L12 38 Z" fill="#3fc3ff" />
    <path d="M50 3 L30 38 H12 Z" fill="#c9f6ff" />
    <path d="M50 3 L70 38 H30 Z" fill="#f2fdff" />
    <path d="M50 3 L88 38 H70 Z" fill="#8fe2ff" />
    <path d="M12 38 H30 L50 107 Z" fill="#7bdcff" />
    <path d="M30 38 H70 L50 107 Z" fill="#46c2ff" />
    <path d="M70 38 H88 L50 107 Z" fill="#1a8be8" />
    <path d="M50 3 L88 38 L50 107 L12 38 Z" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" opacity="0.9" />
  </svg>
);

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
  const [bursts, burst] = useBursts(3);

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
      const at = progressRef.current;
      setEntered((e) => [...e, d]);
      if (d !== answer[at]) {
        setWrong(d);
        livesRef.current -= 1;
        setLives(livesRef.current);
        record(failedRewind(len, at));
        go("fail");
        return;
      }
      progressRef.current = at + 1;
      setProgress(at + 1);
      sfx.pad(len - 1 - at);
      if (at + 1 === len) {
        record(scoreRewind(len, performance.now() - inputStart.current, streakOf(attemptsRef.current, (a) => a.clean)));
        burst({ x: (route.start[1] + 0.5) * 20, y: (route.start[0] + 0.5) * 20, tone: "great", sparks: 18, spread: 130 });
        go("done");
      }
    },
    [answer, len, route, burst],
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
  const spot = (r: number, c: number) => ({ "--r": r, "--c": c }) as CSSProperties;
  const showRoute = phase === "fail" || (phase === "over" && last && !last.clean);
  const tapeVisible = route.tape && (phase === "watch" || phase === "cue");
  const typing = phase === "input" || phase === "done" || phase === "fail";

  const resting = phase !== "input" && phase !== "fail";
  let prompt = "Rewind it home";
  if (phase === "intro") prompt = `${len} hops`;
  else if (phase === "watch") prompt = "Watch the hops";
  else if (phase === "cue") prompt = "Now rewind!";
  else if (phase === "done") prompt = "Home!";
  else if (phase === "fail") prompt = "Wrong way";
  else if (phase === "over") prompt = livesRef.current > 0 ? "Every route rewound!" : "Game over";

  return (
    <div className={s.game} data-testid="rewind" data-phase={phase} data-answer={answer.join(",")} data-level={li}>
      <GameHud round={li + 1} label="Level" prompt={prompt} score={score} lives={{ left: lives, total: LIVES }} />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.stage}`} data-phase={phase} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (swipeFrom.current = null)}>
            <div className={s.board} key={`b${li}-${ti}`}>
              {Array.from({ length: SIZE * SIZE }, (_, i) => {
                const [r, c] = [Math.floor(i / SIZE), i % SIZE];
                return (
                  <span key={i} className={s.cell} data-home={(r === hr && c === hc) || undefined} style={{ "--d": `${(r + c) * 30}ms` } as CSSProperties}>
                    <span className={k.tile} data-under={(phase !== "intro" && r === tr && c === tc) || undefined} />
                  </span>
                );
              })}
              <span className={s.home} style={spot(hr, hc)} data-lit={phase === "done" || undefined}>
                <Home />
              </span>
              {showRoute && (
                <svg viewBox="0 0 100 100" className={s.route} aria-hidden>
                  <polyline points={route.cells.map(([r, c]) => `${(c + 0.5) * 20},${(r + 0.5) * 20}`).join(" ")} />
                </svg>
              )}
              <span
                className={s.token}
                style={{ ...spot(tr, tc), "--hop": `${Math.min(route.hopMs, 420)}ms` } as CSSProperties}
                data-bump={phase === "fail" ? (wrong ?? undefined) : undefined}
                data-rewinding={phase === "input" || phase === "done" || undefined}
                aria-hidden
              >
                <span key={`s${phase === "watch" ? "w" : "r"}${at}`} className={s.shade} />
                <span key={`${phase === "watch" ? "w" : "r"}${at}`} className={s.gem}>
                  <Gem />
                </span>
              </span>
              <Bursts bursts={bursts} />
            </div>
            {phase === "intro" && (
              <BigTitle key={`i${li}-${ti}`} ms={INTRO_MS} sub={li === TAPELESS_FROM && ti === 0 ? "No arrow tape from now on" : ti > 0 ? "New route" : `Level ${li + 1}`}>
                {len} hops
              </BigTitle>
            )}
            {phase === "cue" && (
              <div className={s.cue} aria-hidden>
                <svg viewBox="0 0 24 24">
                  <path d="M11 5.5 L2.5 12 L11 18.5 Z M20.5 5.5 L12 12 L20.5 18.5 Z" fill="#fff" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
        </div>

        <div className={`${s.side} ${beside.roomy}`}>
          <div className={s.tape} aria-hidden style={{ "--n": len } as CSSProperties}>
            {tapeVisible || typing
              ? Array.from({ length: len }, (_, n) => {
                  // While you watch, the tape shows each hop; when you rewind, what you press.
                  const dir = tapeVisible ? (n < (phase === "watch" ? hop : len) ? route.moves[n] : undefined) : entered[n];
                  const bad = phase === "fail" && n === entered.length - 1;
                  return (
                    <span key={n} className={`${k.slot} ${s.slot}`}>
                      {dir && (
                        <span key={`${tapeVisible}${bad}`} className={k.tile} data-tone={bad ? "bad" : tapeVisible ? undefined : "hero"}>
                          <Arrow dir={dir} />
                        </span>
                      )}
                      {bad && (
                        <span className={`${k.tile} ${s.should}`} data-tone="good">
                          <Arrow dir={answer[n]!} />
                        </span>
                      )}
                    </span>
                  );
                })
              : phase === "watch" && <span className={s.tapeHint}>Watch the gem</span>}
          </div>

          <div className={s.pad}>
            {PAD.map((d) => (
              <button
                key={d}
                type="button"
                className={`${k.tile} ${s.key}`}
                data-dir={d}
                data-testid={`rewind-${d}`}
                disabled={phase !== "input"}
                data-on={(phase === "fail" && answer[progress] === d) || undefined}
                data-tone={phase === "fail" && answer[progress] === d ? "good" : phase === "fail" && wrong === d ? "bad" : resting ? undefined : "hero"}
                data-dim={resting || undefined}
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

          <div className={k.foot} aria-live="polite">
            {phase === "done" && last ? (
              <PointsLine points={last.points} parts={[`${last.base} route`, `${last.speed} speed`]} multiplier={last.multiplier} />
            ) : phase === "fail" ? (
              <Miss>{`The way back was ${ARROW[answer[progress]!]}. ${livesRef.current > 0 ? `${livesRef.current} ${livesRef.current === 1 ? "life" : "lives"} left.` : "No lives left."}`}</Miss>
            ) : (
              <p className={`${k.hint} ${beside.hint}`}>
                {phase === "input" ? `Last hop first, reversed · ${progress}\u00a0of\u00a0${len}` : phase === "over" ? `${attempts.filter((a) => a.clean).length} of ${LENGTHS.length} levels` : "Remember every hop"}
                {phase !== "over" && <span className={k.keys}><span className={s.keysToo}>Arrow keys work too</span></span>}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
