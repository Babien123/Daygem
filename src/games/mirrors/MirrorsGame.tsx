"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, useSteady } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Box, createBoxes, HINT_COST, hintSlot, isSolved, type Mirror, parMs, playerGrid, portEntry, scoreBox, trace } from "./logic";
import s from "./Mirrors.module.css";

/** The lasers: the hot middle of the beam and the colour round it. Far apart from each other, and bright on indigo. */
const LASERS = [
  ["#fff0f6", "#ff3f98"],
  ["#e6fbff", "#22d0f5"],
  ["#fff8dc", "#ffc22e"],
  ["#e6fff0", "#3be886"],
  ["#f7edff", "#c98aff"],
] as const;

/** Width of the outer ring (where the light goes in and out) relative to a square of the box. */
const RING = 0.62;

export function MirrorsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const boxes = useMemo(() => createBoxes(seed, difficulty), [seed, difficulty]);
  const run = usePerfectPuzzleRun<PuzzleScore>(boxes.length, onFinish);
  return (
    <Puzzle
      key={`${seed}:${difficulty}:${run.index}`}
      b={boxes[run.index]!}
      round={run.index + 1}
      rounds={boxes.length}
      total={run.total}
      wins={run.results.map((r) => r.points > 0)}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

/** Centre of grid cell (r, c) in board units; r/c may be -1 or n for the outer ring. */
const at = (n: number, rc: number) => (rc < 0 ? RING / 2 : rc >= n ? RING + n + RING / 2 : RING + rc + 0.5);

/** The ring spot (outside the box) of a port. */
function portSpot(n: number, p: number) {
  const { r, c, dr, dc } = portEntry(n, p);
  return { r: r - dr, c: c - dc };
}

function Puzzle({ b, round, rounds, total, wins, result, last, onDone, onNext }: { b: Box; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = b.size;
  const [setting, setSetting] = useState<Mirror[]>(() => b.slots.map(() => 0 as Mirror));
  const [flash, setFlash] = useState<{ slot: number; k: number } | null>(null);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
  const canGiveUp = useAfter(90_000);
  const ref = useRef(setting);
  const hintsRef = useRef(0);
  const doneRef = useRef(false);
  const landedBefore = useRef(0);

  const grid = playerGrid(b, setting);
  const traces = b.lasers.map((l) => trace(n, grid, l.from));
  const landed = traces.map((t, i) => t.exit === b.lasers[i]!.to);
  const home = landed.filter(Boolean).length;
  const filled = setting.filter((m) => m !== 0).length;

  const commit = (next: Mirror[], sound = true) => {
    if (doneRef.current) return;
    ref.current = next;
    setSetting(next);
    if (isSolved(b, next)) {
      doneRef.current = true;
      sfx.solved();
      onDone(scoreBox(b, true, elapsed(), hintsRef.current));
      return;
    }
    const g = playerGrid(b, next);
    const nowHome = b.lasers.filter((l) => trace(n, g, l.from).exit === l.to).length;
    if (sound) {
      if (nowHome > landedBefore.current) sfx.correct(nowHome);
      else sfx.flip();
    }
    landedBefore.current = nowHome;
  };

  const turn = (j: number) => {
    if (doneRef.current) return;
    const next = [...ref.current];
    next[j] = next[j] === 1 ? 2 : 1;
    commit(next);
  };
  const hint = () => {
    const j = hintSlot(b, ref.current);
    if (j === null || doneRef.current) return;
    hintsRef.current++;
    setFlash({ slot: j, k: performance.now() });
    sfx.sparkle();
    const next = [...ref.current];
    next[j] = b.solution[j]!;
    commit(next, false);
  };
  const clear = () => commit(b.slots.map(() => 0 as Mirror), false);
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    ref.current = [...b.solution];
    setSetting([...b.solution]);
    onDone(scoreBox(b, false, elapsed(), hintsRef.current));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const tone = !result ? undefined : !result.solved ? "miss" : result.mistakes ? "good" : "perfect";
  const W = n + 2 * RING;
  const slotOf = new Map(b.slots.map((c, j) => [c, j]));
  const portUse = new Map<number, { laser: number; end: "from" | "to" }>();
  b.lasers.forEach((l, i) => {
    portUse.set(l.from, { laser: i, end: "from" });
    portUse.set(l.to, { laser: i, end: "to" });
  });
  const pct = (v: number) => `${((v / W) * 100).toFixed(3)}%`;
  /** Every beam: its way over the board, and where it bounces (pushed out to the side of the glass it hits). */
  const beams = traces.map((tr, i) => {
    const a = portSpot(n, b.lasers[i]!.from);
    // Out through another laser's door means the same way as that one, backwards: then they run side by side.
    const twin = b.lasers.findIndex((l) => l.from === tr.exit);
    const shift = twin < 0 ? 0 : twin > i ? -0.09 : 0.09;
    const z = portSpot(n, tr.exit);
    const way = [[a.c, a.r], ...tr.cells.map((cell) => [cell % n, Math.floor(cell / n)]), [z.c, z.r]] as [number, number][];
    const hits = tr.cells.flatMap((cell, j) => {
      if (!grid[cell]) return [];
      const [px, py] = way[j]!;
      const [x, y] = way[j + 1]!;
      const [qx, qy] = way[j + 2]!;
      return [{ x: at(n, x) + shift + (px + qx - 2 * x) * 0.075, y: at(n, y) + shift + (py + qy - 2 * y) * 0.075 }];
    });
    return { points: way.map(([x, y]) => `${at(n, x) + shift},${at(n, y) + shift}`).join(" "), hits, end: { x: at(n, z.c) + shift, y: at(n, z.r) + shift } };
  });

  return (
    <div className={s.game} data-testid="mirrors" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Box"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"])} multiplier={1} silent={result.solved} missText="Gave up · here's the setting" /> : "Land every laser on its ring"}
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.stage}`} data-solved={result?.solved || undefined}>
            <div className={s.board} data-testid="mirrors-board" data-size={n} data-slots={b.slots.join(",")} data-solution={b.solution.join(",")} data-solved={result?.solved || undefined}>
              <span className={s.box} style={{ left: pct(RING), top: pct(RING), width: pct(n), height: pct(n), ["--n" as string]: n }} aria-hidden />
              {b.slots.map((cell, j) => {
                const r = Math.floor(cell / n);
                const c = cell % n;
                const m = setting[j]!;
                return (
                  <button
                    key={flash?.slot === j ? `${cell}-${flash.k}` : cell}
                    type="button"
                    className={s.slot}
                    style={{ left: pct(RING + c), top: pct(RING + r), width: pct(1), height: pct(1), ["--at" as string]: `${120 + (r + c) * 45}ms` }}
                    data-slot={j}
                    data-mirror={m}
                    data-flash={flash?.slot === j || undefined}
                    disabled={done}
                    onClick={() => turn(j)}
                    aria-label={`Mirror slot, row ${r + 1} column ${c + 1}: ${m === 0 ? "empty" : m === 1 ? "turned /" : "turned \\"}`}
                  />
                );
              })}
              <svg className={s.light} viewBox={`0 0 ${W} ${W}`} aria-hidden>
                <defs>
                  <linearGradient id="mirrors-glass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#b4ccff" />
                    <stop offset="0.5" stopColor="#97b6ff" />
                    <stop offset="1" stopColor="#6078ee" />
                  </linearGradient>
                  {LASERS.map(([, glow], i) => (
                    <radialGradient key={i} id={`mirrors-flare-${i}`}>
                      <stop offset="0.12" stopColor={glow} />
                      <stop offset="0.28" stopColor={glow} stopOpacity="0.75" />
                      <stop offset="1" stopColor={glow} stopOpacity="0" />
                    </radialGradient>
                  ))}
                </defs>
                {beams.map((beam, i) => (
                  <g key={i} className={s.beam} data-landed={landed[i] || undefined} style={{ ["--hot" as string]: LASERS[i]![0], ["--glow" as string]: LASERS[i]![1] }}>
                    <polyline points={beam.points} className={s.halo} />
                    <polyline points={beam.points} className={s.body} />
                    <polyline points={beam.points} className={s.hot} />
                    {!landed[i] && (
                      <g className={s.stray}>
                        <circle cx={beam.end.x} cy={beam.end.y} r={0.34} fill={`url(#mirrors-flare-${i})`} />
                        <circle cx={beam.end.x} cy={beam.end.y} r={0.08} fill={LASERS[i]![0]} />
                      </g>
                    )}
                  </g>
                ))}
                {b.slots.map((cell, j) => (
                  <g key={cell} transform={`translate(${at(n, cell % n)} ${at(n, Math.floor(cell / n))})`}>
                    <g className={s.mirror} data-m={setting[j]}>
                      <rect x={-0.5} y={-0.05} width={1} height={0.2} rx={0.09} className={s.shade} />
                      <rect x={-0.52} y={-0.11} width={1.04} height={0.22} rx={0.1} fill="url(#mirrors-glass)" className={s.glass} />
                      <rect x={-0.43} y={-0.07} width={0.62} height={0.05} rx={0.025} fill="#fff" />
                    </g>
                  </g>
                ))}
                {beams.map((beam, i) => beam.hits.map((h, j) => <circle key={`${i}-${j}`} cx={h.x} cy={h.y} r={0.4} fill={`url(#mirrors-flare-${i})`} />))}
              </svg>
              {Array.from({ length: 4 * n }, (_, p) => {
                const { r, c } = portSpot(n, p);
                const use = portUse.get(p);
                const style = { left: pct(at(n, c)), top: pct(at(n, r)) };
                if (!use) return <span key={`p${p}`} className={s.notch} style={style} aria-hidden />;
                const [hot, glow] = LASERS[use.laser]!;
                const { dr, dc } = portEntry(n, p);
                return (
                  <span
                    key={`p${p}`}
                    className={s.port}
                    style={{ ...style, width: pct(0.62), ["--hot" as string]: hot, ["--glow" as string]: glow, ["--way" as string]: `${(Math.atan2(dr, dc) * 180) / Math.PI}deg` }}
                    data-port={p}
                    data-end={use.end}
                    data-hit={(use.end === "to" && landed[use.laser]) || undefined}
                    role="img"
                    aria-label={use.end === "from" ? `Laser ${use.laser + 1} starts here` : `Target of laser ${use.laser + 1}${landed[use.laser] ? ", lit" : ""}`}
                  >
                    {use.end === "from" ? (
                      <svg viewBox="-20 -20 40 40" aria-hidden>
                        <path d="M9 -6.5 18.5 0 9 6.5Z" className={s.nozzle} />
                        <circle r="11.5" className={s.lamp} />
                        <path d="M-6.5 -3.5a7.5 7.5 0 0 1 7-4.5" className={s.gleam} />
                      </svg>
                    ) : (
                      <svg viewBox="-20 -20 40 40" aria-hidden>
                        <g className={s.rays}>
                          {Array.from({ length: 8 }, (_, i) => (
                            <path key={i} d="M0 -16.5V-23" transform={`rotate(${i * 45 + 22})`} />
                          ))}
                        </g>
                        <circle r="10.5" className={s.hole} />
                        <circle r="10.5" className={s.rim} />
                        <circle r="7.5" className={s.fill} />
                      </svg>
                    )}
                  </span>
                );
              })}
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "All home"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={home === b.lasers.length || undefined}>
              <span className={lk.pips} aria-hidden>
                {landed.map((l, i) => (
                  <i key={i} className={s.pip} data-on={l || undefined} style={{ ["--glow" as string]: LASERS[i]![1] }} />
                ))}
              </span>
              <span>
                <b data-testid="mirrors-home">{home}</b> of {b.lasers.length} lasers home
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(b)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <Tools>
                <Tool icon="hint" onClick={hint} cost={HINT_COST} testId="mirrors-hint">
                  Hint
                </Tool>
                <Tool icon="clear" onClick={clear} disabled={filled === 0}>
                  Clear
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              <p className={k.hint}>
                {home === b.lasers.length && filled < b.slots.length ? "Every laser lands, but every slot needs a mirror. Only one full setting works." : "Tap a slot to place a mirror, tap again to turn it. Each laser must leave the box at the ring of its colour."}
              </p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result!.solved ? `${b.lasers.length} ${b.lasers.length === 1 ? "laser" : "lasers"} home in ${formatTime(result!.ms)}.` : "Only this setting lands every laser at once."}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
                {last ? "See results" : "Next box"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
