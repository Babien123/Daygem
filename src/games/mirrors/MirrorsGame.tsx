"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Box, createBoxes, HINT_COST, hintSlot, isSolved, type Mirror, parMs, playerGrid, portEntry, scoreBox, trace } from "./logic";
import s from "./Mirrors.module.css";

/** Laser colours: core and glow, distinct and bright on charcoal. */
export const LASER_COLORS = [
  ["#ffb3c6", "#ff5c86"],
  ["#a8e6ff", "#38b6ff"],
  ["#ffe39a", "#f5b52e"],
  ["#b9f5c9", "#3fcf78"],
  ["#dcc6ff", "#9a6bff"],
] as const;

/** Width of the outer ring (ports) relative to a box cell. */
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

function Puzzle({ b, round, rounds, total, result, last, onDone, onNext }: { b: Box; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = b.size;
  const [setting, setSetting] = useState<Mirror[]>(() => b.slots.map(() => 0 as Mirror));
  const [hints, setHints] = useState(0);
  const [flash, setFlash] = useState<{ slot: number; k: number } | null>(null);
  const done = !!result;
  const clock = useClock(done);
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
      onDone(scoreBox(b, true, clock.elapsed(), hintsRef.current));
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
    setHints(hintsRef.current);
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
    onDone(scoreBox(b, false, clock.elapsed(), hintsRef.current));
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
  const pct = (v: number) => `${(v / W) * 100}%`;

  return (
    <div className={s.game} data-testid="mirrors" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Box"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"])} multiplier={1} silent={result.solved} missText="Gave up · here's the setting" /> : "Land every laser on its ring"}
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-good={home === b.lasers.length || undefined}>
          Lasers home <b data-testid="mirrors-home">{home}</b>
          <span className={s.of}>/{b.lasers.length}</span>
        </span>
        <span data-good={filled === b.slots.length || undefined}>
          Mirrors <b>{filled}</b>
          <span className={s.of}>/{b.slots.length}</span>
        </span>
        {hints > 0 && (
          <span data-warn>
            Hints <b>{hints}</b>
          </span>
        )}
      </div>
      <SpeedMeter ms={parMs(b)} frozen={done} />
      <div className={s.wrap} style={{ width: "min(100%, 470px, 54dvh)" }}>
        <div className={s.board} data-testid="mirrors-board" data-size={n} data-slots={b.slots.join(",")} data-solution={b.solution.join(",")} data-solved={result?.solved || undefined}>
          <span className={s.box} style={{ left: pct(RING), top: pct(RING), width: pct(n), height: pct(n) }} aria-hidden />
          {Array.from({ length: n * n }, (_, i) => {
            const r = Math.floor(i / n);
            const c = i % n;
            const style = { left: pct(RING + c), top: pct(RING + r), width: pct(1), height: pct(1) };
            const j = slotOf.get(i);
            if (j === undefined) return <span key={i} className={s.floor} style={style} aria-hidden />;
            const m = setting[j]!;
            return (
              <button
                key={flash?.slot === j ? `${i}-${flash.k}` : i}
                type="button"
                className={s.slot}
                style={style}
                data-slot={j}
                data-mirror={m}
                data-flash={flash?.slot === j || undefined}
                disabled={done}
                onClick={() => turn(j)}
                aria-label={`Mirror slot, row ${r + 1} column ${c + 1}: ${m === 0 ? "empty" : m === 1 ? "turned /" : "turned \\"}`}
              >
                <span className={s.mirror} data-m={m} />
              </button>
            );
          })}
          <svg className={s.beams} viewBox={`0 0 ${W} ${W}`} aria-hidden>
            {traces.map((t, i) => {
              const a = portSpot(n, b.lasers[i]!.from);
              const z = portSpot(n, t.exit);
              const pts = [[a.c, a.r], ...t.cells.map((cell) => [cell % n, Math.floor(cell / n)]), [z.c, z.r]].map(([c, r]) => `${at(n, c!)},${at(n, r!)}`).join(" ");
              const [core, glow] = LASER_COLORS[i]!;
              return (
                <g key={i} data-landed={landed[i] || undefined}>
                  <polyline points={pts} fill="none" stroke={glow} strokeWidth={0.22} strokeLinejoin="round" strokeLinecap="round" opacity={landed[i] ? 0.4 : 0.22} />
                  <polyline points={pts} fill="none" stroke={core} strokeWidth={0.07} strokeLinejoin="round" strokeLinecap="round" opacity={landed[i] ? 1 : 0.75} />
                  {!landed[i] && <circle cx={at(n, z.c)} cy={at(n, z.r)} r={0.12} fill={core} className={s.stray} />}
                </g>
              );
            })}
          </svg>
          {Array.from({ length: 4 * n }, (_, p) => {
            const { r, c } = portSpot(n, p);
            const use = portUse.get(p);
            const style = { left: pct(at(n, c)), top: pct(at(n, r)) };
            if (!use) return <span key={`p${p}`} className={s.notch} style={style} aria-hidden />;
            const [core, glow] = LASER_COLORS[use.laser]!;
            return (
              <span
                key={`p${p}`}
                className={use.end === "from" ? s.emitter : s.target}
                style={{ ...style, ["--core" as string]: core, ["--glow" as string]: glow }}
                data-port={p}
                data-hit={(use.end === "to" && landed[use.laser]) || undefined}
                role="img"
                aria-label={use.end === "from" ? `Laser ${use.laser + 1} starts here` : `Target of laser ${use.laser + 1}${landed[use.laser] ? ", lit" : ""}`}
              />
            );
          })}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Solution" : "All home"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            <div className={k.tools}>
              <button type="button" className={k.ghostBtn} onClick={hint} data-testid="mirrors-hint">
                Hint −{HINT_COST}
              </button>
              <button type="button" className={k.ghostBtn} onClick={clear} disabled={filled === 0}>
                Clear
              </button>
            </div>
            {canGiveUp && (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            )}
          </div>
          <p className={k.hint}>
            {home === b.lasers.length && filled < b.slots.length ? "Every laser lands, but every slot needs a mirror. Only one full setting works." : "Tap a slot to place a mirror, tap again to turn it. Each laser must leave the box at the ring of its colour."}
          </p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>{result!.solved ? <>{b.lasers.length} lasers home in <b>{formatTime(result!.ms)}</b>.</> : "Only this setting lands every laser at once."}</span>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
            {last ? "See results" : "Next box"} →
          </button>
        </div>
      )}
    </div>
  );
}
