"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, usePuzzleRun, useSteady } from "@/games/kit/logic-kit";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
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
      wins={run.wins}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

/** Where an island's shore is, and how far under it a bridge reaches, in cells. */
const R = 0.34;
const UNDER = 0.24;

/** Small waves all over the water, the same ones every time: [x, y, width] in % of the sea. */
const RIPPLES = Array.from({ length: 34 }, (_, i) => [(i * 61.8 + 4) % 97, (i * 37.3 + ((i * i) % 7) * 3 + 3) % 98, 5 + ((i * 7) % 5) * 1.3] as const);
function Ripples() {
  // Two pictures that drift, not two paths in one: a moving path is drawn again every frame.
  return [0, 1].map((g) => (
    <svg key={g} className={s.ripples} data-g={g} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d={RIPPLES.filter((_, i) => i % 2 === g).map(([x, y, w]) => `M${x.toFixed(1)} ${y.toFixed(1)}q${(w / 2).toFixed(1)} -1.7 ${w.toFixed(1)} 0`).join("")} />
    </svg>
  ));
}

/** One lane of planks between two islands. */
function Planks({ x1, y1, x2, y2, wide }: { x1: number; y1: number; x2: number; y2: number; wide: number }) {
  const flat = y1 === y2;
  const long = flat ? x2 - x1 : y2 - y1;
  const n = Math.max(2, Math.round(long / 0.125));
  const gaps = Array.from({ length: n - 1 }, (_, i) => {
    const at = (flat ? x1 : y1) + (long * (i + 1)) / n;
    return flat ? `M${at.toFixed(3)} ${(y1 - wide / 2).toFixed(3)}v${wide}` : `M${(x1 - wide / 2).toFixed(3)} ${at.toFixed(3)}h${wide}`;
  }).join("");
  const at = { x1, y1, x2, y2 };
  return (
    <>
      <line {...at} className={s.shade} strokeWidth={wide} pathLength={1} transform="translate(0.03 0.12)" />
      <line {...at} className={s.edge} strokeWidth={wide} pathLength={1} transform="translate(0 0.05)" />
      <line {...at} className={s.wood} strokeWidth={wide} pathLength={1} />
      <path d={gaps} className={s.gaps} />
    </>
  );
}

function Archipelago({ p, round, rounds, total, wins, result, last, onDone, onNext }: { p: Puzzle; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const [counts, setCounts] = useState<number[]>(() => p.edges.map(() => 0));
  const [sel, setSel] = useState<number | null>(null);
  const [aim, setAim] = useState<number | null>(null);
  const [blocked, setBlocked] = useState<{ edges: number[]; k: number } | null>(null);
  const [pulse, setPulse] = useState<{ islands: Set<number>; k: number } | null>(null);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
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
      onDone(scoreBridges(p, true, elapsed()));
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
    onDone(scoreBridges(p, false, elapsed()));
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
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit} style={{ ["--ratio" as string]: p.cols / p.rows }}>
          <div className={`${k.stage} ${s.sea}`} data-solved={result?.solved || undefined}>
            <Ripples />
            <div
              ref={boardRef}
              className={s.board}
              style={{ ["--cols" as string]: p.cols }}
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
                {p.edges.map((e, i) => {
                  const a = p.islands[e.a]!;
                  const b = p.islands[e.b]!;
                  const v = counts[i]!;
                  const isAim = aim === i;
                  const isBlocked = blocked?.edges.includes(i);
                  if (!v && !isAim && !isBlocked) return null;
                  const x1 = cx(a.c) + (e.horiz ? UNDER : 0);
                  const y1 = cy(a.r) + (e.horiz ? 0 : UNDER);
                  const x2 = cx(b.c) - (e.horiz ? UNDER : 0);
                  const y2 = cy(b.r) - (e.horiz ? 0 : UNDER);
                  // Aiming shows what letting go would give: one more lane, or none if there are two.
                  const lanes = (isAim && v < 2 ? v + 1 : v || 1) === 2 ? [-0.125, 0.125] : [0];
                  return (
                    <g key={isBlocked ? `${i}-${blocked!.k}` : `${i}-${v}`} className={s.bridge} data-aim={(isAim && (v === 2 ? "off" : "on")) || undefined} data-blocked={isBlocked || undefined} data-v={v}>
                      {lanes.map((d) => (
                        <Planks key={d} x1={x1 + (e.horiz ? 0 : d)} x2={x2 + (e.horiz ? 0 : d)} y1={y1 + (e.horiz ? d : 0)} y2={y2 + (e.horiz ? d : 0)} wide={lanes.length > 1 ? 0.17 : 0.23} />
                      ))}
                    </g>
                  );
                })}
                {/* A foam ring in as many pieces as bridges wanted: each bridge turns one gold. */}
                {p.islands.map((isl, i) => {
                  const has = Math.min(deg[i]!, isl.need);
                  const ring = { cx: cx(isl.c), cy: cy(isl.r) + 0.03, r: 0.435, pathLength: isl.need, transform: `rotate(-90 ${cx(isl.c)} ${cy(isl.r) + 0.03})` };
                  return (
                    <g key={`r${i}`} className={s.ring} data-state={deg[i]! === isl.need ? "full" : deg[i]! > isl.need ? "over" : undefined}>
                      <circle {...ring} strokeDasharray={isl.need > 1 ? "0.74 0.26" : undefined} />
                      {has > 0 && <circle {...ring} className={s.got} strokeDasharray={isl.need > 1 ? `${"0.74 0.26 ".repeat(has)}0 99` : undefined} />}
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
                    key={`i${i}`}
                    type="button"
                    className={s.island}
                    data-island={i}
                    data-state={state}
                    data-sel={sel === i || undefined}
                    data-reach={reach.has(i) || undefined}
                    style={{ left: `${(isl.c / p.cols) * 100}%`, top: `${(isl.r / p.rows) * 100}%`, width: `${100 / p.cols}%`, height: `${100 / p.rows}%` }}
                    onPointerDown={(e) => down(e, i)}
                    onClick={(e) => e.detail === 0 && tapIsland(i)}
                    disabled={done}
                    aria-label={`Island ${i + 1}, needs ${isl.need}, has ${d}`}
                  >
                    <span key={pulsing ? pulse!.k : 0} className={s.disc} data-pulse={pulsing || undefined} style={{ animationDelay: done ? `${(isl.r + isl.c) * 55}ms` : undefined }}>
                      {isl.need}
                    </span>
                  </button>
                );
              })}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "Connected"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={full === p.islands.length || undefined}>
              <span className={lk.pips} aria-hidden>
                {p.islands.map((_, i) => (
                  <i key={i} data-on={i < full ? "good" : undefined} />
                ))}
              </span>
              <span>
                <b>{full}</b> of {p.islands.length} islands
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(p)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <Tools className={lk.roomy}>
                <Tool icon="clear" onClick={clear} disabled={counts.every((c) => c === 0)}>
                  Clear all
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              <p className={k.hint}>Drag from an island to its neighbour, or tap both. Once more makes it two, again takes it away. No crossings, and all islands must join up.</p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result!.solved ? `All ${p.islands.length} islands joined in ${formatTime(result!.ms)}.` : "Every island linked, no crossings: that was the only way."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
                {last ? "See results" : "Next map"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
