"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { iso, pts } from "@/games/kit/spatial-iso";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { DieSvg, Gem, GemPad, Pips, Wall } from "./Art";
import { BOARDS, createBoards, type Die, type Dir, DIR_VEC, type Result, scoreBoard, step, topOf } from "./logic";
import s from "./Roll.module.css";

const A = 30;
const ROLL_MS = 190;
type Phase = "play" | "won" | "reveal";
const ARROWS: { dir: Dir; label: string; glyph: string }[] = [
  { dir: "west", label: "Roll up-left", glyph: "↖" },
  { dir: "north", label: "Roll up-right", glyph: "↗" },
  { dir: "south", label: "Roll down-left", glyph: "↙" },
  { dir: "east", label: "Roll down-right", glyph: "↘" },
];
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
  const [bump, setBump] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const queued = useRef<Dir | null>(null);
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
        setPhase("won");
      } else {
        sfx.timeUp();
        setPhase("reveal");
      }
    },
    [phase, b],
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

  const roll = useCallback(
    (dir: Dir) => {
      if (phase !== "play") return;
      if (animRef.current) {
        queued.current = dir;
        return;
      }
      const from = dieRef.current;
      const to = step(from, dir, b.n, walls);
      if (!to) {
        sfx.back();
        setBump((k) => k + 1);
        return;
      }
      sfx.flip();
      setMoves((m) => m + 1);
      setAnim({ from, to, dir, t: 0 });
    },
    [phase, b.n, walls],
  );
  const rollRef = useRef(roll);
  rollRef.current = roll;

  // Time-based roll animation; the die lands, then any queued move goes.
  const animKey = anim ? `${anim.from.x},${anim.from.y},${anim.dir},${moves}` : null;
  useEffect(() => {
    if (!animKey) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, Math.max(0, performance.now() - start) / ROLL_MS);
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
      if (a.to.y * b.n + a.to.x === b.gem && topOf(a.to.r) === b.want) {
        queued.current = null;
        finishRef.current(true);
        return;
      }
      const q = queued.current;
      queued.current = null;
      if (q) rollRef.current(q);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animKey, b]);

  const reset = () => {
    if (phase !== "play" || anim) return;
    sfx.whoosh();
    setDie(b.start);
  };

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      const nb = boards[index + 1]!;
      setDie(nb.start);
      setMoves(0);
      setAnim(null);
      queued.current = null;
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
  const n = b.n;
  const won = phase !== "play" && results[index]?.solved === true;

  // Painter's order: walls and the die by depth.
  const items: { key: number; node: ReactNode }[] = b.walls.map((c) => ({ key: (c % n) + Math.floor(c / n), node: <Wall key={`w${c}`} x={c % n} y={Math.floor(c / n)} A={A} /> }));
  const dieDepth = anim ? Math.max(anim.from.x + anim.from.y, anim.to.x + anim.to.y) + 0.5 : shown.x + shown.y + 0.5;
  items.push({
    key: dieDepth,
    node: (
      <g key="die" className={won ? s.dieWon : undefined}>
        <DieSvg x={shown.x} y={shown.y} r={shown.r} dir={anim ? DIR_VEC[anim.dir] : null} t={anim?.t ?? 0} A={A} />
      </g>
    ),
  });
  items.sort((p, q) => p.key - q.key);
  const gx = b.gem % n;
  const gy = Math.floor(b.gem / n);
  const gemCovered = !anim && die.x === gx && die.y === gy;

  const minX = -n * A - 6;
  const minY = -A * 1.9;
  const w = 2 * n * A + 12;
  const h = n * A + A * 1.9 + 8;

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
              <span className={s.bad}>
                <MissSound />
                Time&apos;s up
              </span>
            )
          ) : phase === "won" ? (
            <span className={s.good}>On the gem!</span>
          ) : (
            <span className={s.ask}>
              Gem needs <Face n={b.want} /> on top
            </span>
          )
        }
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: b.ms } : null}
      />
      <div className={s.play}>
        <div className={s.stage} data-phase={phase} data-won={won || undefined}>
          <svg
            ref={svgRef}
            key={`b${index}`}
            viewBox={`${minX} ${minY} ${w} ${h}`}
            className={s.board}
            data-bump={bump ? bump % 2 : undefined}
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
            {Array.from({ length: n * n }, (_, c) => {
              const x = c % n;
              const y = Math.floor(c / n);
              return <polygon key={c} points={pts(P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0))} className={s.tile} data-alt={(x + y) % 2 || undefined} />;
            })}
            <polygon points={pts(P(0, n, 0), P(n, n, 0), P(n, n, -0.25), P(0, n, -0.25))} className={s.edgeL} />
            <polygon points={pts(P(n, 0, 0), P(n, n, 0), P(n, n, -0.25), P(n, 0, -0.25))} className={s.edgeR} />
            {!gemCovered && <GemPad x={gx} y={gy} want={b.want} A={A} />}
            {items.map((it) => it.node)}
            {(!gemCovered || won) && <Gem x={gx} y={gy} A={A} won={won} />}
            {won && (
              <g transform={`translate(${P(gx + 0.5, gy + 0.5, 1.2)[0]} ${P(gx + 0.5, gy + 0.5, 1.2)[1]})`} className={s.burst}>
                <ellipse rx="30" ry="15" className={s.wave} />
                {Array.from({ length: 12 }, (_, k) => (
                  <line key={k} x1="0" y1="-18" x2="0" y2="-34" transform={`rotate(${k * 30})`} />
                ))}
              </g>
            )}
          </svg>
        </div>
        <div className={s.side}>
          <div className={s.stats}>
            <span>
              <b className="num" data-testid="roll-moves">
                {moves}
              </b>{" "}
              rolls · par {b.par}
            </span>
            <span className={s.now}>
              on top now <Face n={topOf(die.r)} />
            </span>
          </div>
          {phase === "reveal" ? (
            <button type="button" className={s.next} onClick={next} autoFocus>
              {index + 1 < BOARDS ? "Next board" : "See results"} →
            </button>
          ) : (
            <div className={s.pad}>
              {ARROWS.map((a) => (
                <button key={a.dir} type="button" className={s.arrow} data-dir={a.dir} aria-label={a.label} disabled={phase !== "play"} onPointerDown={(e) => (e.preventDefault(), roll(a.dir))} onClick={(e) => e.detail === 0 && roll(a.dir)}>
                  {a.glyph}
                </button>
              ))}
              <button type="button" className={s.reset} onClick={reset} disabled={phase !== "play" || (die === b.start && !anim)}>
                ↺ Start again
              </button>
            </div>
          )}
          <p className={s.hint}>{phase === "reveal" ? (r?.solved ? `Done in ${r.moves} rolls. Par was ${b.par}.` : `Par was ${b.par}: ${b.solution.map((d) => ARROWS.find((a) => a.dir === d)!.glyph).join(" ")}`) : "Swipe the board or tap a square next to the die. Opposite faces add to 7."}</p>
        </div>
      </div>
    </div>
  );
}

function Face({ n }: { n: number }) {
  return (
    <svg viewBox="-0.6 -0.6 1.2 1.2" className={s.face} aria-label={`${n}`} role="img">
      <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.16" fill="#f6f3ec" />
      <Pips n={n} />
    </svg>
  );
}
