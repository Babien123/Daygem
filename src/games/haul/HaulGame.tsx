"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { regionPath, seams } from "@/games/kit/grid-outline";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, useSteady } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { White } from "@/games/kit/White";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createLevels, type Dir, HINT_COST, type HaulScore, hintStep, isSolved, type Level, parMs, type Position, scoreLevel, step, stuckCrates, walkPath } from "./logic";
import s from "./Haul.module.css";

const KEYS: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };

export function HaulGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const levels = useMemo(() => createLevels(seed, difficulty), [seed, difficulty]);
  const run = usePerfectPuzzleRun<HaulScore>(levels.length, onFinish, (r) => r.mistakes === 0 && r.moves <= r.par);
  return (
    <Warehouse
      key={`${seed}:${difficulty}:${run.index}`}
      l={levels[run.index]!}
      round={run.index + 1}
      rounds={levels.length}
      total={run.total}
      wins={run.results.map((r) => r.points > 0)}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

function Warehouse({ l, round, rounds, total, wins, result, last, onDone, onNext }: { l: Level; round: number; rounds: number; total: number; wins: boolean[]; result?: HaulScore; last: boolean; onDone: (r: HaulScore) => void; onNext: () => void }) {
  const n = l.size;
  const start: Position = useMemo(() => ({ player: l.player, crates: l.crates }), [l]);
  const [pos, setPos] = useState<Position>(start);
  const [history, setHistory] = useState<Position[]>([]);
  const [facing, setFacing] = useState<Dir>(2);
  const [hintFlash, setHintFlash] = useState<{ dir: Dir; k: number } | null>(null);
  const [noWay, setNoWay] = useState(false);
  const [bump, setBump] = useState(0);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
  const canGiveUp = useAfter(120_000);
  const posRef = useRef(pos);
  const histRef = useRef(history);
  const hintsRef = useRef(0);
  const doneRef = useRef(false);
  const walkRef = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; id: number } | null>(null);

  /** Floor squares, plus walls that touch floor (the rest of the outer block is left blank). */
  const tiles = useMemo(
    () =>
      l.walls.map((w, i) => {
        if (!w) return "floor";
        const r = Math.floor(i / n);
        const c = i % n;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && cc >= 0 && rr < n && cc < n && !l.walls[rr * n + cc]) return "wall";
          }
        return "void";
      }),
    [l, n],
  );
  const goals = useMemo(() => new Set(l.goals), [l]);
  /** The walls as one body with round corners. */
  const wall = useMemo(() => {
    const kinds = tiles.map((t) => (t === "wall" ? 1 : t === "floor" ? 2 : 0));
    // The stripe runs on top of the wall, round the floor.
    return { d: regionPath(n, kinds, 1, 0.03, 0.24, 0.16), seams: seams(n, kinds, 0.26, 1), stripe: regionPath(n, kinds, 2, -0.13, 0.27, 0.13) };
  }, [tiles, n]);

  const stopWalk = () => {
    if (walkRef.current !== null) window.clearInterval(walkRef.current);
    walkRef.current = null;
  };
  useEffect(() => stopWalk, []);

  const apply = (next: Position, hist: Position[]) => {
    posRef.current = next;
    histRef.current = hist;
    setPos(next);
    setHistory(hist);
    setNoWay(false);
  };

  /** One step; returns false when blocked. */
  const move = (dir: Dir, fromWalk = false): boolean => {
    if (doneRef.current) return false;
    if (!fromWalk) stopWalk();
    setFacing(dir);
    const cur = posRef.current;
    const r = step(l, cur, dir);
    if (!r) {
      if (!fromWalk) {
        setBump(performance.now());
        sfx.tap();
      }
      return false;
    }
    const next = { player: r.player, crates: r.crates };
    apply(next, [...histRef.current, cur]);
    if (r.pushed) {
      const moved = r.crates.find((c, j) => c !== cur.crates[j])!;
      if (goals.has(moved)) sfx.correct(r.crates.filter((c) => goals.has(c)).length);
      else if (stuckCrates(l, [moved]).length) sfx.thud();
      else sfx.place();
    }
    if (isSolved(l, next.crates)) {
      doneRef.current = true;
      stopWalk();
      sfx.solved();
      onDone(scoreLevel(l, true, elapsed(), histRef.current.length, hintsRef.current));
    }
    return true;
  };

  const walkTo = (cell: number) => {
    const path = walkPath(l, posRef.current, cell);
    if (!path || !path.length) return;
    stopWalk();
    const queue = [...path];
    move(queue.shift()!, true);
    if (!queue.length) return;
    walkRef.current = window.setInterval(() => {
      const d = queue.shift();
      if (d === undefined || !move(d, true) || !queue.length) stopWalk();
    }, 75);
  };

  const undo = () => {
    stopWalk();
    const h = histRef.current;
    if (!h.length || doneRef.current) return;
    apply(h[h.length - 1]!, h.slice(0, -1));
    sfx.back();
  };
  const restart = () => {
    stopWalk();
    if (doneRef.current || !histRef.current.length) return;
    apply(start, []);
    sfx.back();
  };
  const hint = () => {
    stopWalk();
    if (doneRef.current) return;
    const d = hintStep(l, posRef.current);
    if (d === null) {
      setNoWay(true);
      sfx.wrong();
      return;
    }
    hintsRef.current++;
    setHintFlash({ dir: d, k: performance.now() });
    sfx.sparkle();
    move(d, true);
  };
  const giveUp = () => {
    if (doneRef.current) return;
    stopWalk();
    doneRef.current = true;
    onDone(scoreLevel(l, false, elapsed(), histRef.current.length, hintsRef.current));
  };

  const latest = useRef({ move, undo, restart, onNext, done });
  latest.current = { move, undo, restart, onNext, done };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const L = latest.current;
      if (L.done) {
        if (e.key === "Enter") L.onNext();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (KEYS[e.key] !== undefined) {
        e.preventDefault();
        L.move(KEYS[e.key]!);
      } else if (e.key === "z" || e.key === "Z" || e.key === "u" || e.key === "Backspace") {
        e.preventDefault();
        L.undo();
      } else if ((e.key === "r" || e.key === "R") && tag !== "INPUT") {
        L.restart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Swipe to step, tap to walk (or to step/push when the square is right beside you). */
  const onPointerDown = (e: React.PointerEvent) => {
    if (done || e.button > 0) return;
    press.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p || done || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      return;
    }
    const rect = boardRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * n);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * n);
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    const cell = r * n + c;
    const pr = Math.floor(posRef.current.player / n);
    const pc = posRef.current.player % n;
    const dist = Math.abs(r - pr) + Math.abs(c - pc);
    if (dist === 1) move(r < pr ? 0 : c > pc ? 1 : r > pr ? 2 : 3);
    else if (dist > 1 && !l.walls[cell] && !posRef.current.crates.includes(cell)) walkTo(cell);
  };

  const moves = history.length;
  const stuck = stuckCrates(l, pos.crates);
  const onPad = pos.crates.filter((c) => goals.has(c)).length;
  const tone = !result ? undefined : !result.solved ? "miss" : result.moves <= result.par && !result.mistakes ? "perfect" : "good";
  const cellStyle = (i: number) => ({ width: `${100 / n}%`, height: `${100 / n}%`, transform: `translate(${(i % n) * 100}%, ${Math.floor(i / n) * 100}%)` });

  const warn = stuck.length ? "That crate is wedged in a corner and can never move again. Undo." : noWay ? "No way to finish from here. Undo or restart." : null;

  return (
    <div className={s.game} data-testid="haul" data-phase={done ? "done" : "play"}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Warehouse"
        prompt={
          result ? (
            <PointsLine points={result.points} parts={namedParts(result, ["hint", "hints"], result.moves <= result.par ? "on par" : `par (+${result.moves - result.par} steps)`)} multiplier={1} silent={result.solved} missText="Gave up" />
          ) : (
            "Every crate onto a pad"
          )
        }
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.hall}`} data-solved={result?.solved || undefined}>
            <div
              ref={boardRef}
              className={s.board}
              style={{ ["--n" as string]: n }}
              data-testid="haul-board"
              data-size={n}
              data-solved={result?.solved || undefined}
              data-player={pos.player}
              data-crates={pos.crates.join(",")}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (press.current = null)}
              role="application"
              aria-label="Warehouse. Use the arrow keys to walk and push, Z to undo."
            >
              {tiles.map((t, i) =>
                t !== "floor" ? null : (
                  <span key={i} className={s.floor} style={cellStyle(i)} data-cell={i} data-dark={(Math.floor(i / n) + (i % n)) % 2 === 1 || undefined}>
                    {goals.has(i) && <span className={s.pad} data-full={pos.crates.includes(i) || undefined} />}
                  </span>
                ),
              )}
              <svg viewBox={`0 0 ${n} ${n}`} className={s.walls} aria-hidden>
                <defs>
                  <linearGradient id="haul-top" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" className={s.lit} />
                    <stop offset="1" className={s.deep} />
                  </linearGradient>
                </defs>
                <path d={wall.d} fillRule="evenodd" className={s.shade} transform="translate(0 .24)" />
                <path d={wall.d} fillRule="evenodd" className={s.side} transform="translate(0 .13)" />
                <path d={wall.d} fillRule="evenodd" fill="url(#haul-top)" />
                <path d={wall.seams} className={s.seam} />
                <path d={wall.d} className={s.rim} transform="translate(0 .02)" />
                <path d={wall.stripe} className={s.stripe} />
              </svg>
              {pos.crates.map((c, j) => (
                <span key={`c${j}`} className={s.actor} style={cellStyle(c)} data-crate={j}>
                  <span className={s.crate} data-home={goals.has(c) || undefined} data-stuck={stuck.includes(j) || undefined} style={{ ["--at" as string]: `${j * 90}ms` }}>
                    <Crate />
                  </span>
                </span>
              ))}
              <span className={s.actor} style={cellStyle(pos.player)}>
                <span key={bump} className={s.player} data-facing={facing} data-bump={bump ? true : undefined}>
                  <span className={s.ball} data-step={moves % 2}>
                    {[0, 1].map((i) => (
                      <i key={i} className={s.eye}>
                        <White />
                      </i>
                    ))}
                  </span>
                </span>
                {hintFlash && (
                  <svg key={hintFlash.k} viewBox="0 0 24 24" className={s.hintArrow} style={{ ["--turn" as string]: `${hintFlash.dir * 90}deg` }} aria-hidden>
                    <path d="M12 21V5M5 11.5 12 4l7 7.5" />
                  </svg>
                )}
              </span>
            </div>
            {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Gave up" : tone === "perfect" ? "On par!" : "Hauled"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact} data-good={onPad === l.goals.length || undefined}>
              <span className={lk.pips} aria-hidden>
                {l.goals.map((g, i) => (
                  <i key={g} data-on={i < onPad ? "good" : undefined} />
                ))}
              </span>
              <span>
                <b>{onPad}</b> of {l.goals.length} {l.goals.length === 1 ? "crate" : "crates"}
              </span>
            </span>
            <span className={lk.fact} data-good={(result?.solved && moves <= l.par) || undefined}>
              <span>
                <b data-testid="haul-moves">{moves}</b> {moves === 1 ? "step" : "steps"}, par {l.par}
              </span>
            </span>
          </div>
          <SpeedClock ms={parMs(l)} elapsed={elapsed} stoppedAt={result?.ms} />
          {!done ? (
            <>
              <Tools>
                <Tool icon="undo" onClick={undo} disabled={!moves} testId="haul-undo">
                  Undo
                </Tool>
                <Tool icon="reset" onClick={restart} disabled={!moves}>
                  Restart
                </Tool>
                <Tool icon="hint" onClick={hint} cost={HINT_COST} testId="haul-hint">
                  Hint
                </Tool>
                {canGiveUp && (
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                )}
              </Tools>
              {warn ? (
                <p className={s.warn} role="status">
                  {warn}
                </p>
              ) : (
                <p className={k.hint}>
                  Swipe to walk, or tap a square to go there. Walk into a crate to push it.<span className={k.keys}> Arrow keys walk, Z undoes.</span>
                </p>
              )}
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>{result!.solved ? `${result!.moves} steps in ${formatTime(result!.ms)}. Par was ${result!.par}.` : `This one can be done in ${l.par} steps.`}</p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
                {last ? "See results" : "Next warehouse"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A wooden crate from above. It takes its colours from the CSS around it: wood, or green once it stands on a pad. */
function Crate() {
  return (
    <svg viewBox="0 0 40 44" className={s.box} aria-hidden>
      <rect x="1" y="5" width="38" height="38" rx="7" className={s.woodEdge} />
      <rect x="1" y="1" width="38" height="38" rx="7" className={s.wood} />
      <rect x="7.5" y="7.5" width="25" height="25" rx="3" className={s.woodIn} />
      <path d="M8 15.8h24M8 24.2h24" className={s.plank} />
      <path d="M9.5 30.5 30.5 9.5M9.5 9.5l21 21" className={s.braceEdge} />
      <path d="M9.5 30.5 30.5 9.5M9.5 9.5l21 21" className={s.brace} />
      <rect x="1.7" y="1.7" width="36.6" height="36.6" rx="6.4" className={s.shine} />
      <path d="M7 4h22" className={s.gleam} />
      <g className={s.nail}><circle cx="4.7" cy="4.9" r="1.2" /><circle cx="35.3" cy="4.9" r="1.2" /><circle cx="4.7" cy="35.2" r="1.2" /><circle cx="35.3" cy="35.2" r="1.2" /></g>
    </svg>
  );
}
