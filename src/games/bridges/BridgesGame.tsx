"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock, usePuzzleRun } from "@/games/kit/logic-kit";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { blockers, createPuzzles, degrees, edgeBetween, isSolved, parMs, type Puzzle, scoreBridges } from "./logic";
import s from "./Bridges.module.css";

export function BridgesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const run = usePuzzleRun<PuzzleScore>(puzzles.length, onFinish);
  return (
    <Archipelago
      key={`${seed}:${difficulty}:${run.index}`}
      p={puzzles[run.index]!}
      round={run.index + 1}
      rounds={puzzles.length}
      total={run.total}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

const R = 0.34;

function Archipelago({ p, round, rounds, total, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const [counts, setCounts] = useState<number[]>(() => p.edges.map(() => 0));
  const [sel, setSel] = useState<number | null>(null);
  const [aim, setAim] = useState<number | null>(null);
  const [blocked, setBlocked] = useState<{ edges: number[]; k: number } | null>(null);
  const [pulse, setPulse] = useState<{ islands: Set<number>; k: number } | null>(null);
  const done = !!result;
  const clock = useClock(done);
  const canGiveUp = useAfter(90_000);
  const countsRef = useRef(counts);
  const doneRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ island: number; x0: number; y0: number; cell: number; moved: boolean } | null>(null);

  const deg = degrees(p, counts);
  const full = deg.filter((d, i) => d === p.islands[i]!.need).length;

  /** 0 → 1 → 2 → 0 bridges on an edge. */
  const cycle = (e: number) => {
    if (doneRef.current || e < 0) return;
    const cur = countsRef.current;
    const nextV = (cur[e]! + 1) % 3;
    if (nextV > 0) {
      const b = blockers(p, cur, e);
      if (b.length) {
        setBlocked({ edges: [e, ...b], k: performance.now() });
        sfx.thud();
        return;
      }
    }
    const next = [...cur];
    next[e] = nextV;
    countsRef.current = next;
    setCounts(next);
    const before = degrees(p, cur);
    const after = degrees(p, next);
    const ed = p.edges[e]!;
    const nowFull = [ed.a, ed.b].filter((i) => after[i] === p.islands[i]!.need && before[i] !== after[i]);
    if (isSolved(p, next)) {
      doneRef.current = true;
      setSel(null);
      sfx.solved();
      setPulse({ islands: new Set(p.islands.map((_, i) => i)), k: performance.now() });
      onDone(scoreBridges(p, true, clock.elapsed()));
      return;
    }
    if (nextV === 0) sfx.back();
    else if (nowFull.length) {
      sfx.hit(nowFull.length + nextV);
      setPulse({ islands: new Set(nowFull), k: performance.now() });
    } else sfx.select(nextV + 1);
  };

  /** The edge leaving island i in the direction of (dx, dy). */
  const edgeToward = (i: number, dx: number, dy: number) => {
    const horiz = Math.abs(dx) > Math.abs(dy);
    const sign = Math.sign(horiz ? dx : dy);
    const me = p.islands[i]!;
    return p.edges.findIndex((e) => {
      if (e.horiz !== horiz || (e.a !== i && e.b !== i)) return false;
      const o = p.islands[e.a === i ? e.b : e.a]!;
      return Math.sign(horiz ? o.c - me.c : o.r - me.r) === sign;
    });
  };

  const down = (e: React.PointerEvent, i: number) => {
    if (doneRef.current) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const cell = (boardRef.current?.getBoundingClientRect().width ?? 360) / p.cols;
    drag.current = { island: i, x0: e.clientX, y0: e.clientY, cell, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (Math.hypot(dx, dy) < d.cell * 0.35) {
      if (!d.moved) return;
      setAim(null);
      return;
    }
    d.moved = true;
    setAim(edgeToward(d.island, dx, dy));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    setAim(null);
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (d.moved && Math.hypot(dx, dy) >= d.cell * 0.35) {
      const edge = edgeToward(d.island, dx, dy);
      if (edge >= 0) cycle(edge);
      else sfx.tap();
      setSel(null);
      return;
    }
    tapIsland(d.island);
  };

  const tapIsland = (i: number) => {
    if (doneRef.current) return;
    if (sel === null || sel === i) {
      setSel(sel === i ? null : i);
      sfx.tap();
      return;
    }
    const edge = edgeBetween(p, sel, i);
    if (edge >= 0) {
      cycle(edge);
      setSel(null);
    } else {
      setSel(i);
      sfx.tap();
    }
  };

  const clear = () => {
    if (doneRef.current) return;
    const zero = p.edges.map(() => 0);
    countsRef.current = zero;
    setCounts(zero);
    setSel(null);
    sfx.back();
  };
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    countsRef.current = [...p.solution];
    setCounts([...p.solution]);
    setSel(null);
    onDone(scoreBridges(p, false, clock.elapsed()));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
      if (e.key === "Escape") setSel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  // Islands the selected one can reach (for the tap-tap flow).
  const reach = useMemo(() => {
    if (sel === null) return new Set<number>();
    return new Set(p.edges.flatMap((e) => (e.a === sel ? [e.b] : e.b === sel ? [e.a] : [])));
  }, [sel, p.edges]);

  const tone = !result ? undefined : !result.solved ? "miss" : "perfect";
  const cx = (c: number) => c + 0.5;
  const cy = (r: number) => r + 0.5;

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Map"
        prompt={
          result ? (
            <PointsLine points={result.points} parts={scoreParts(result)} multiplier={1} silent={result.solved} missText="Gave up · here's the map" />
          ) : (
            "Bridge every island to its number"
          )
        }
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-good={full === p.islands.length || undefined}>
          Islands done <b>{full}</b>
          <span className={s.of}>/{p.islands.length}</span>
        </span>
      </div>
      <SpeedMeter ms={parMs(p)} frozen={done} />
      <div className={s.wrap} style={{ width: `min(100%, 460px, calc(50dvh * ${p.cols / p.rows}))` }}>
        <div
          ref={boardRef}
          className={s.board}
          style={{ aspectRatio: `${p.cols} / ${p.rows}` }}
          data-testid="bridges-board"
          data-solution={p.edges.map((e, i) => `${e.a}-${e.b}-${p.solution[i]}`).join(",")}
          data-done={done || undefined}
          data-solved={result?.solved || undefined}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            drag.current = null;
            setAim(null);
          }}
        >
          <svg className={s.svg} viewBox={`0 0 ${p.cols} ${p.rows}`} aria-hidden>
            {Array.from({ length: p.rows }, (_, r) => Array.from({ length: p.cols }, (_, c) => <circle key={`${r}-${c}`} cx={cx(c)} cy={cy(r)} r="0.035" className={s.dot} />))}
            {p.edges.map((e, i) => {
              const a = p.islands[e.a]!;
              const b = p.islands[e.b]!;
              const v = counts[i]!;
              const isAim = aim === i;
              const isBlocked = blocked?.edges.includes(i);
              if (!v && !isAim && !isBlocked) return null;
              const x1 = cx(a.c) + (e.horiz ? R : 0);
              const y1 = cy(a.r) + (e.horiz ? 0 : R);
              const x2 = cx(b.c) - (e.horiz ? R : 0);
              const y2 = cy(b.r) - (e.horiz ? 0 : R);
              const off = (d: number) => (e.horiz ? [0, d] : [d, 0]);
              const lines = v === 2 ? [off(-0.09), off(0.09)] : [off(0)];
              return (
                <g key={isBlocked ? `${i}-${blocked!.k}` : `${i}-${v}`} className={s.bridge} data-aim={isAim || undefined} data-blocked={isBlocked || undefined} data-v={v}>
                  {(v ? lines : [off(0)]).map(([ox, oy], j) => (
                    <line key={j} x1={x1 + ox!} y1={y1 + oy!} x2={x2 + ox!} y2={y2 + oy!} />
                  ))}
                </g>
              );
            })}
          </svg>
          {p.edges.map((e, i) =>
            counts[i]! > 0 && !done ? (
              <button
                key={`hit${i}`}
                type="button"
                className={s.hit}
                data-horiz={e.horiz || undefined}
                style={
                  e.horiz
                    ? { left: `${((p.islands[e.a]!.c + 0.5 + R) / p.cols) * 100}%`, width: `${((p.islands[e.b]!.c - p.islands[e.a]!.c - 2 * R) / p.cols) * 100}%`, top: `${((p.islands[e.a]!.r + 0.5) / p.rows) * 100}%` }
                    : { top: `${((p.islands[e.a]!.r + 0.5 + R) / p.rows) * 100}%`, height: `${((p.islands[e.b]!.r - p.islands[e.a]!.r - 2 * R) / p.rows) * 100}%`, left: `${((p.islands[e.a]!.c + 0.5) / p.cols) * 100}%` }
                }
                onClick={() => cycle(i)}
                aria-label={`Bridge ${e.a + 1} to ${e.b + 1}, ${counts[i]} lane${counts[i] === 1 ? "" : "s"}. Tap for ${counts[i] === 2 ? "none" : "two"}.`}
              />
            ) : null,
          )}
          {p.islands.map((isl, i) => {
            const d = deg[i]!;
            const state = d === isl.need ? "full" : d > isl.need ? "over" : "open";
            const pulsing = pulse?.islands.has(i);
            return (
              <button
                key={pulsing ? `i${i}-${pulse!.k}` : `i${i}`}
                type="button"
                className={s.island}
                data-island={i}
                data-state={state}
                data-sel={sel === i || undefined}
                data-reach={reach.has(i) || undefined}
                data-pulse={pulsing || undefined}
                style={{ left: `${(isl.c / p.cols) * 100}%`, top: `${(isl.r / p.rows) * 100}%`, width: `${100 / p.cols}%`, height: `${100 / p.rows}%`, animationDelay: done ? `${(isl.r + isl.c) * 50}ms` : undefined }}
                onPointerDown={(e) => down(e, i)}
                onClick={(e) => e.detail === 0 && tapIsland(i)}
                disabled={done}
                aria-label={`Island ${i + 1}, needs ${isl.need}, has ${d}`}
              >
                <span className={s.disc}>{isl.need}</span>
              </button>
            );
          })}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "Connected"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            <div className={k.tools}>
              <button type="button" className={k.ghostBtn} onClick={clear} disabled={counts.every((c) => c === 0)}>
                Clear all
              </button>
            </div>
            {canGiveUp && (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            )}
          </div>
          <p className={k.hint}>Drag from an island toward a neighbour (or tap one, then the other) to add a bridge. Again for two, again to remove. Bridges can&apos;t cross; all islands must join up.</p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>{result!.solved ? <>All {p.islands.length} islands joined in <b>{formatTime(result!.ms)}</b>.</> : "Every island linked, no crossings: that was the only way."}</span>
          <button type="button" className={k.next} onClick={onNext} autoFocus>
            {last ? "See results" : "Next map"} →
          </button>
        </div>
      )}
    </div>
  );
}
