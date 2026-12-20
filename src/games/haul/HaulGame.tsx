"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createLevels, type Dir, HINT_COST, type HaulScore, hintStep, isSolved, type Level, parMs, type Position, scoreLevel, step, stuckCrates, walkPath } from "./logic";
import s from "./Haul.module.css";

const KEYS: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
const ARROW = ["↑", "→", "↓", "←"];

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
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

function Warehouse({ l, round, rounds, total, result, last, onDone, onNext }: { l: Level; round: number; rounds: number; total: number; result?: HaulScore; last: boolean; onDone: (r: HaulScore) => void; onNext: () => void }) {
  const n = l.size;
  const start: Position = useMemo(() => ({ player: l.player, crates: l.crates }), [l]);
  const [pos, setPos] = useState<Position>(start);
  const [history, setHistory] = useState<Position[]>([]);
  const [facing, setFacing] = useState<Dir>(2);
  const [hints, setHints] = useState(0);
  const [hintFlash, setHintFlash] = useState<{ dir: Dir; k: number } | null>(null);
  const [noWay, setNoWay] = useState(false);
  const [bump, setBump] = useState(0);
  const done = !!result;
  const clock = useClock(done);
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
      onDone(scoreLevel(l, true, clock.elapsed(), histRef.current.length, hintsRef.current));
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
    setHints(hintsRef.current);
    setHintFlash({ dir: d, k: performance.now() });
    sfx.sparkle();
    move(d, true);
  };
  const giveUp = () => {
    if (doneRef.current) return;
    stopWalk();
    doneRef.current = true;
    onDone(scoreLevel(l, false, clock.elapsed(), histRef.current.length, hintsRef.current));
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
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-good={(moves <= l.par && onPad === l.goals.length) || undefined} data-warn={moves > l.par || undefined}>
          Steps <b data-testid="haul-moves">{moves}</b>
          <span className={s.of}> par {l.par}</span>
        </span>
        <span data-good={onPad === l.goals.length || undefined}>
          Crates <b>{onPad}</b>
          <span className={s.of}>/{l.goals.length}</span>
        </span>
        {hints > 0 && (
          <span data-warn>
            Hints <b>{hints}</b>
          </span>
        )}
      </div>
      <SpeedMeter ms={parMs(l)} frozen={done} />
      <div className={s.wrap} style={{ width: "min(100%, 460px, 54dvh)" }}>
        <div
          ref={boardRef}
          className={s.board}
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
            t === "void" ? null : (
              <span key={i} className={t === "wall" ? s.wall : s.floor} style={cellStyle(i)} data-cell={i} data-dark={t === "floor" && (Math.floor(i / n) + (i % n)) % 2 === 1 ? true : undefined}>
                {goals.has(i) && <span className={s.pad} />}
              </span>
            ),
          )}
          {pos.crates.map((c, j) => (
            <span key={`c${j}`} className={s.actor} style={cellStyle(c)} data-crate={j}>
              <span className={s.crate} data-home={goals.has(c) || undefined} data-stuck={stuck.includes(j) || undefined} />
            </span>
          ))}
          <span className={s.actor} style={cellStyle(pos.player)}>
            <span key={bump} className={s.player} data-facing={facing} data-bump={bump ? true : undefined}>
              <span className={s.eye} />
            </span>
            {hintFlash && (
              <span key={hintFlash.k} className={s.hintArrow} aria-hidden>
                {ARROW[hintFlash.dir]}
              </span>
            )}
          </span>
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Gave up" : tone === "perfect" ? "On par!" : "Hauled"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            <div className={k.tools}>
              <button type="button" className={k.ghostBtn} onClick={undo} disabled={!moves} data-testid="haul-undo">
                Undo
              </button>
              <button type="button" className={k.ghostBtn} onClick={restart} disabled={!moves}>
                Restart
              </button>
              <button type="button" className={k.ghostBtn} onClick={hint} data-testid="haul-hint">
                Hint −{HINT_COST}
              </button>
            </div>
            {canGiveUp && (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            )}
          </div>
          <p className={`${k.hint} ${stuck.length || noWay ? s.warn : ""}`}>
            {stuck.length ? "That crate is wedged in a corner and can never move again. Undo." : noWay ? "No way to finish from here. Undo or restart." : "Swipe or use the arrow keys to walk. Tap a square to walk there. Walk into a crate to push it. Z undoes."}
          </p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>
            {result!.solved ? (
              <>
                {result!.moves} steps (par {result!.par}) in <b>{formatTime(result!.ms)}</b>.
              </>
            ) : (
              `This one can be done in ${l.par} steps.`
            )}
          </span>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
            {last ? "See results" : "Next warehouse"} →
          </button>
        </div>
      )}
    </div>
  );
}
