"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { Scene } from "@/games/kit/Scene";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { faceMatrix, iso, pts } from "@/games/kit/spatial-iso";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Crate, DieSvg, Gem, GemPad, Pips } from "./Art";
import { BOARDS, createBoards, type Die, type Dir, DIR_VEC, DIRS, type Result, scoreBoard, step, topOf } from "./logic";
import s from "./Roll.module.css";

const A = 30;
const ROLL_MS = 190;
/** The game's own slower rolls when it shows the way. */
const SHOW_MS = 330;
type Phase = "play" | "won" | "reveal";
const PAD: { dir: Dir; label: string; key: string }[] = [
  { dir: "west", label: "Roll up-left", key: "←" },
  { dir: "north", label: "Roll up-right", key: "↑" },
  { dir: "south", label: "Roll down-left", key: "↓" },
  { dir: "east", label: "Roll down-right", key: "→" },
];
const ANGLE: Record<Dir, number> = { east: 33, south: 147, west: 213, north: 327 };
const KEYS: Record<string, Dir> = { ArrowUp: "north", ArrowRight: "east", ArrowDown: "south", ArrowLeft: "west", w: "north", d: "east", s: "south", a: "west" };

export function RollGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const b = boards[index]!;
  const walls = useMemo(() => new Set(b.walls), [b]);
  const [phase, setPhase] = useState<Phase>("play");
  const [die, setDie] = useState<Die>(b.start);
  const [moves, setMoves] = useState(0);
  const [anim, setAnim] = useState<{ from: Die; to: Die; dir: Dir; t: number } | null>(null);
  const [bump, setBump] = useState<{ id: number; dir: Dir } | null>(null);
  /** The squares the die has stood on, in order. */
  const [trail, setTrail] = useState<number[]>([]);
  /** Time was up: the steps the game still has to show, and how many it has done. */
  const showing = useRef<Dir[]>([]);
  const [shownSteps, setShownSteps] = useState(0);
  const [bursts, burst] = useBursts();
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const queued = useRef<Dir[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dieRef = useRef(die);
  dieRef.current = die;
  const animRef = useRef(anim);
  animRef.current = anim;
  const movesRef = useRef(moves);
  movesRef.current = moves;

  const finishBoard = useCallback(
    (solved: boolean) => {
      if (phase !== "play") return;
      const r = scoreBoard(b, solved, movesRef.current, performance.now() - shownAt.current, streakOf(resultsRef.current, (x) => x.solved));
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      if (solved) {
        sfx.solved();
        burst({ x: 50, y: 45, tone: "great", sparks: 26, spread: 1.5 });
        setPhase("won");
      } else {
        sfx.timeUp();
        setPhase("reveal");
      }
    },
    [phase, b, burst],
  );
  const finishRef = useRef(finishBoard);
  finishRef.current = finishBoard;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => finishRef.current(false), boards[index]!.ms);
    return () => window.clearTimeout(id);
  }, [index, boards]);

  useEffect(() => {
    if (phase !== "won") return;
    const id = window.setTimeout(() => setPhase("reveal"), 1000);
    return () => window.clearTimeout(id);
  }, [phase]);

  const go = useCallback((from: Die, to: Die, dir: Dir) => {
    sfx.flip();
    setTrail((l) => [...(l.length ? l : [from.y * b.n + from.x]), to.y * b.n + to.x]);
    setAnim({ from, to, dir, t: 0 });
  }, [b.n]);

  // Out of time: the die goes back and rolls the shortest way itself.
  const showNext = useCallback(() => {
    const dir = showing.current.shift();
    if (!dir) return;
    const to = step(dieRef.current, dir, b.n, walls);
    if (to) go(dieRef.current, to, dir);
    setShownSteps((k) => k + 1);
  }, [b.n, walls, go]);
  const showNextRef = useRef(showNext);
  showNextRef.current = showNext;
  const lost = phase === "reveal" && results[index]?.solved === false;
  useEffect(() => {
    if (!lost) return;
    const id = window.setTimeout(() => {
      setAnim(null);
      setTrail([]);
      setDie(b.start);
      dieRef.current = b.start;
      showing.current = [...b.solution];
      showNextRef.current();
    }, 700);
    return () => window.clearTimeout(id);
  }, [lost, b]);

  const roll = useCallback(
    (dir: Dir) => {
      if (phase !== "play") return;
      if (animRef.current) {
        if (queued.current.length < 3) queued.current.push(dir);
        return;
      }
      const from = dieRef.current;
      const to = step(from, dir, b.n, walls);
      if (!to) {
        sfx.back();
        setBump((o) => ({ id: (o?.id ?? 0) + 1, dir }));
        return;
      }
      setMoves((m) => m + 1);
      go(from, to, dir);
    },
    [phase, b.n, walls, go],
  );
  const rollRef = useRef(roll);
  rollRef.current = roll;

  const lostRef = useRef(lost);
  lostRef.current = lost;

  // Time-based roll animation; the die lands, then the next queued move goes.
  const animKey = anim ? `${anim.from.x},${anim.from.y},${anim.dir},${moves}` : null;
  useEffect(() => {
    if (!animKey) return;
    const start = performance.now();
    const ms = showing.current.length || lostRef.current ? SHOW_MS : ROLL_MS;
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, Math.max(0, performance.now() - start) / ms);
      if (t < 1) {
        setAnim((a) => (a ? { ...a, t } : a));
        raf = requestAnimationFrame(tick);
        return;
      }
      const a = animRef.current!;
      setAnim(null);
      animRef.current = null;
      setDie(a.to);
      dieRef.current = a.to;
      sfx.place();
      if (lostRef.current) {
        showNextRef.current();
        return;
      }
      if (a.to.y * b.n + a.to.x === b.gem && topOf(a.to.r) === b.want) {
        queued.current = [];
        finishRef.current(true);
        return;
      }
      const q = queued.current.shift();
      if (q) rollRef.current(q);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animKey, b]);

  const reset = () => {
    if (phase !== "play" || anim) return;
    sfx.whoosh();
    setDie(b.start);
    setTrail([]);
  };

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      const nb = boards[index + 1]!;
      setDie(nb.start);
      setMoves(0);
      setAnim(null);
      setTrail([]);
      setBump(null);
      showing.current = [];
      setShownSteps(0);
      queued.current = [];
      setPhase("play");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, boards, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") return next();
      const d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (d && phase === "play") {
        e.preventDefault();
        roll(d);
      }
      if ((e.key === "r" || e.key === "R") && phase === "play") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Swipe on the board (any diagonal), or tap a square next to the die.
  const svgRef = useRef<SVGSVGElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: ReactPointerEvent) => {
    const d0 = down.current;
    down.current = null;
    if (!d0 || phase !== "play") return;
    const dx = e.clientX - d0.x;
    const dy = e.clientY - d0.y;
    if (Math.hypot(dx, dy) > 24) {
      // Screen diagonals: down-right east, down-left south, up-left west, up-right north.
      roll(dx > 0 ? (dy > 0 ? "east" : "north") : dy > 0 ? "south" : "west");
      return;
    }
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const fx = (p.x / A + (2 * p.y) / A) / 2;
    const fy = ((2 * p.y) / A - p.x / A) / 2;
    const cx = Math.floor(fx);
    const cy = Math.floor(fy);
    const cur = dieRef.current;
    const ddx = cx - cur.x;
    const ddy = cy - cur.y;
    if (Math.abs(ddx) + Math.abs(ddy) !== 1) return;
    roll(ddx === 1 ? "east" : ddx === -1 ? "west" : ddy === 1 ? "south" : "north");
  };

  const r = phase === "reveal" ? results[index] : undefined;
  const shown = anim ? anim.from : die;
  const P = (x: number, y: number, z: number) => iso(x, y, z, A);
  const mid = (c: number) => P((c % n) + 0.5, Math.floor(c / n) + 0.5, 0);
  const n = b.n;
  const won = phase !== "play" && results[index]?.solved === true;
  const home = !anim && die.y * n + die.x === b.gem && topOf(die.r) === b.want;

  // Painter's order: crates and the die by depth.
  const items: { key: number; node: ReactNode }[] = b.walls.map((c) => ({ key: (c % n) + Math.floor(c / n), node: <Crate key={`w${c}`} x={c % n} y={Math.floor(c / n)} A={A} /> }));
  const dieDepth = anim ? Math.max(anim.from.x + anim.from.y, anim.to.x + anim.to.y) + 0.5 : shown.x + shown.y + 0.5;
  const [bx, by] = bump ? P(DIR_VEC[bump.dir][0], DIR_VEC[bump.dir][1], 0) : [0, 0];
  items.push({
    key: dieDepth,
    node: (
      <g key="die" className={s.die} data-won={won || undefined} data-bump={bump ? bump.id % 2 : undefined} style={{ "--bx": `${bx * 0.16}px`, "--by": `${by * 0.16}px` } as CSSProperties}>
        <DieSvg x={shown.x} y={shown.y} r={shown.r} dir={anim ? DIR_VEC[anim.dir] : null} t={anim ? anim.t * anim.t * (3 - 2 * anim.t) : 0} A={A} />
      </g>
    ),
  });
  items.sort((p, q) => p.key - q.key);
  const gx = b.gem % n;
  const gy = Math.floor(b.gem / n);
  const gemCovered = !anim && die.x === gx && die.y === gy;
  const open = phase === "play" && !anim ? DIRS.filter((d) => step(die, d, n, walls)) : [];

  const rim = 0.16;
  const side = (z0: number, z1: number, inset: number) => {
    const [lo, hi] = [-rim + inset, n + rim - inset];
    return { left: pts(P(lo, hi, z0), P(hi, hi, z0), P(hi, hi, z1), P(lo, hi, z1)), right: pts(P(hi, lo, z0), P(hi, hi, z0), P(hi, hi, z1), P(hi, lo, z1)) };
  };
  const grass = side(0, -0.3, 0);
  const soil = side(-0.3, -0.62, 0.1);
  const plate = (from: number, to: number, z: number) => pts(P(from, from, z), P(to, from, z), P(to, to, z), P(from, to, z));

  return (
    <div className={s.game} data-wide>
      <GameHud
        round={index + 1}
        rounds={BOARDS}
        label="Board"
        prompt={
          r ? (
            r.solved ? (
              <PointsLine points={r.points} parts={["100 home", `${r.tidy} par`, `${r.speed} speed`]} multiplier={r.multiplier} silent />
            ) : (
              <>
                <MissSound />
                Time&apos;s up
              </>
            )
          ) : phase === "won" ? (
            <span className={s.yes}>On the gem!</span>
          ) : (
            <span className={s.ask}>
              Gem needs <Face n={b.want} hot /> on top
            </span>
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: b.ms } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={won ? "right" : lost ? "wrong" : undefined}>
          <Scene kind="hills" className={s.hills} />
          <svg
            ref={svgRef}
            key={`b${index}`}
            viewBox={`${-(n + 0.4) * A} ${-A * 1.9} ${(2 * n + 0.8) * A} ${(n + 3) * A}`}
            className={s.board}
            data-testid="roll-board"
            data-phase={phase}
            data-x={die.x}
            data-y={die.y}
            data-top={topOf(die.r)}
            data-solution={b.solution.join(",")}
            onPointerDown={onDown}
            onPointerUp={onUp}
            role="img"
            aria-label={`A ${n} by ${n} board. The die shows ${topOf(die.r)} on top.`}
          >
            <defs>
              <linearGradient id="roll-beam" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#ff8cc6" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ff8cc6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points={plate(0.1, n + 0.1, -1)} className={s.under} />
            <polygon points={soil.left} className={s.soilL} />
            <polygon points={soil.right} className={s.soilR} />
            <polygon points={grass.left} className={s.grassL} />
            <polygon points={grass.right} className={s.grassR} />
            <polygon points={plate(-rim, n + rim, 0)} className={s.grass} />
            {Array.from({ length: n * n }, (_, c) => {
              const x = c % n;
              const y = Math.floor(c / n);
              return <rect key={c} x="-0.5" y="-0.5" width="1" height="1" rx="0.09" transform={faceMatrix([x + 0.5, y + 0.5, 0], [0.97, 0, 0], [0, 0.97, 0], A)} className={s.square} data-alt={(x + y) % 2 || undefined} />;
            })}
            <GemPad x={gx} y={gy} want={b.want} A={A} />
            {trail.length > 1 && <polyline points={pts(...trail.map(mid))} className={s.trail} data-shown={lost || undefined} />}
            {open.map((d) => {
              const v = DIR_VEC[d];
              return (
                <g key={d} transform={faceMatrix([die.x + 0.5 + v[0], die.y + 0.5 + v[1], 0], [v[0], v[1], 0], [-v[1], v[0], 0], A)}>
                  <path d="M-0.24 0H0.23M0.03 -0.2L0.23 0L0.03 0.2" className={s.way} />
                </g>
              );
            })}
            {!anim && trail.length > 1 && <ellipse key={trail.length} cx={mid(die.y * n + die.x)[0]} cy={mid(die.y * n + die.x)[1]} rx={A} ry={A / 2} className={s.dust} />}
            {items.map((it) => it.node)}
            {!gemCovered && <polygon points={pts(P(gx + 0.06, gy + 0.94, 0), P(gx + 0.94, gy + 0.94, 0), P(gx + 0.94, gy + 0.06, 0), P(gx + 0.94, gy + 0.06, 1.7), P(gx + 0.06, gy + 0.94, 1.7))} className={s.beam} />}
            {(!gemCovered || won) && (
              <Gem x={gx} y={gy} A={A} className={won ? s.gemWon : s.gem}>
                <path d="M15 -15Q15.5 -9.5 21 -9Q15.5 -8.5 15 -3Q14.5 -8.5 9 -9Q14.5 -9.5 15 -15Z" className={s.spark} />
              </Gem>
            )}
          </svg>
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          <div className={s.facts}>
            <div className={s.fact} data-home={(phase === "play" && !anim && topOf(die.r) === b.want) || home || undefined}>
              <Face n={topOf(die.r)} hot />
              <span>on top now</span>
            </div>
            <div className={s.fact} data-want>
              <Face n={b.want} hot />
              <span>the gem needs</span>
            </div>
            <div className={s.fact}>
              <b data-testid="roll-moves">{moves}</b>
              <span>{moves === 1 ? "roll" : "rolls"} · par {b.par}</span>
            </div>
          </div>
          {phase === "reveal" ? (
            <div className={s.after}>
              {r?.solved ? (
                <p className={k.hint}>{`Done in ${r.moves} ${r.moves === 1 ? "roll" : "rolls"}. Par was ${b.par}.`}</p>
              ) : (
                <div className={s.path} role="img" aria-label={`The way in ${b.par}: ${b.solution.map((d) => PAD.find((q) => q.dir === d)!.label.slice(5)).join(", ")}`}>
                  {b.solution.map((d, i) => (
                    <span key={i} data-done={i < shownSteps || undefined}>
                      <Arrow dir={d} />
                    </span>
                  ))}
                </div>
              )}
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < BOARDS ? "Next board" : "See results"} →
              </button>
            </div>
          ) : (
            <div className={s.pad}>
              {PAD.map((q) => (
                <button key={q.dir} type="button" className={`${k.tile} ${s.arrow}`} data-dir={q.dir} aria-label={q.label} disabled={phase !== "play"} onPointerDown={(e) => (e.preventDefault(), roll(q.dir))} onClick={(e) => e.detail === 0 && roll(q.dir)}>
                  <Arrow dir={q.dir} />
                  <span className={`${k.keycap} ${s.key}`}>{q.key}</span>
                </button>
              ))}
              <button type="button" className={s.reset} aria-label="Start again" onClick={reset} disabled={phase !== "play" || (die === b.start && !anim)}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M5.5 12a6.5 6.5 0 1 0 2.3 -5" />
                  <path d="M8.6 2.600L7.6 7.200L12.2 7.9" />
                </svg>
              </button>
            </div>
          )}
          <p className={`${k.hint} ${s.tip}`}>Swipe the board or tap a square next to the die. Opposite faces add to 7.</p>
        </div>
      </div>
    </div>
  );
}

function Face({ n, hot }: { n: number; hot?: boolean }) {
  return (
    <svg viewBox="-0.55 -0.55 1.1 1.18" className={s.face} aria-label={`${n}`} role="img">
      <rect x="-0.5" y="-0.42" width="1" height="1" rx="0.24" fill="#9b83dd" />
      <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.24" fill="#fff" />
      <Pips n={n} fill={hot ? "#ee2c82" : undefined} rim="#e8dcff" r={0.105} />
    </svg>
  );
}

function Arrow({ dir }: { dir: Dir }) {
  return (
    <svg viewBox="0 0 40 40" className={s.glyph} aria-hidden>
      <path d="M7 20H31M21 9L32 20L21 31" transform={`rotate(${ANGLE[dir]} 20 20)`} />
    </svg>
  );
}
