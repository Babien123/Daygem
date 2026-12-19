"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps } from "@/platform/types";
import { board, createPuzzles, HINT_COST, hintMove, isOn, litCount, press, type Result, scorePuzzle, solution } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Blackout.module.css";

export function BlackoutGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const p = puzzles[index]!;
  const b = board(p.n);
  const N = p.n;
  const CELLS = b.cells;
  const MASKS = b.masks;
  const [history, setHistory] = useState<number[]>([p.start]);
  const [presses, setPresses] = useState<number[]>([]);
  const [hints, setHints] = useState(0);
  const [hinted, setHinted] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [pulse, setPulse] = useState<{ at: number; k: number } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const resultsRef = useRef<Result[]>([]);
  const startedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const state = history[history.length - 1]!;
  const res = results[index];
  const done = !!res;
  const gaveUp = done && !res.solved;
  const shownSolution = useMemo(() => (gaveUp ? new Set(solution(N, state)) : null), [gaveUp, state, N]);

  // Reset the board in the same render the index changes, so the previous (dark) board never flashes
  // and a tap can't land on stale state.
  const [shownIndex, setShownIndex] = useState(index);
  const [shownPuzzles, setShownPuzzles] = useState(puzzles);
  if (shownIndex !== index || shownPuzzles !== puzzles) {
    setShownIndex(index);
    setShownPuzzles(puzzles);
    setHistory([p.start]);
    setPresses([]);
    setHints(0);
    setHinted(null);
    setPulse(null);
  }
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    startedAt.current = performance.now();
  }, [index, puzzles]);

  const record = useCallback(
    (r: Result) => {
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
    },
    [],
  );

  const tap = (i: number) => {
    if (done) return;
    const nextState = press(b, state, i);
    const moves = presses.length + 1;
    setHistory((h) => [...h, nextState]);
    setPresses((ps) => [...ps, i]);
    setPulse({ at: i, k: moves });
    setHinted(null);
    if (nextState === 0) sfx.solved();
    else sfx.select(Math.max(0, 6 - Math.round(litCount(nextState) / 2)));
    if (nextState === 0) record(scorePuzzle(true, moves, p.par, performance.now() - startedAt.current, hints));
  };

  const undo = () => {
    if (done || history.length < 2) return;
    setHistory((h) => h.slice(0, -1));
    setPresses((ps) => ps.slice(0, -1));
    setHinted(null);
  };
  const reset = () => {
    if (done) return;
    // Taps keep counting after a reset, so restarting isn't free.
    setHistory([p.start]);
    setHinted(null);
  };
  const hint = () => {
    if (done || hinted !== null) return;
    setHints((h) => h + 1);
    setHinted(hintMove(N, state));
    sfx.flip();
  };
  const giveUp = () => !done && record(scorePuzzle(false, presses.length, p.par, 0, hints));

  const next = useCallback(() => {
    if (index + 1 < puzzles.length) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.solved), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, puzzles.length, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") next();
      if (!done && (e.key === "z" || e.key === "Backspace")) undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const affected = hover !== null && !done ? MASKS[hover]! : 0;
  const lit = litCount(state);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={puzzles.length}
        label="Board"
        prompt={
          res ? (
            <PointsLine
              points={res.points}
              parts={res.solved ? ["200 solved", `${res.efficiency} par`, `${res.speed} speed`, ...(res.hints ? [`−${res.hints * HINT_COST} hints`] : [])] : []}
              multiplier={1}
              silent={res.solved}
              missText="Gave up · here's the shortest way"
            />
          ) : (
            "Turn every light off"
          )
        }
        score={sumPoints(results)}
        timer={null}
      />
      <div className={s.stats}>
        <span>
          Par <b>{p.par}</b>
        </span>
        <span data-over={presses.length > p.par || undefined}>
          Taps <b data-testid="blackout-moves">{presses.length}</b>
        </span>
        <span>
          Lit <b>{lit}</b>
        </span>
      </div>
      <div
        className={s.board}
        data-testid="blackout-board"
        data-state={state}
        data-solved={res?.solved || undefined}
        data-size={N}
        style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
        onPointerLeave={() => setHover(null)}
      >
        {Array.from({ length: CELLS }, (_, i) => {
          const on = isOn(state, i);
          const dist = pulse ? Math.abs((pulse.at % N) - (i % N)) + Math.abs(Math.floor(pulse.at / N) - Math.floor(i / N)) : 9;
          return (
            <button
              key={`${i}-${pulse && (MASKS[pulse.at]! >> i) & 1 ? pulse.k : 0}`}
              type="button"
              className={s.cell}
              data-cell={i}
              data-on={on || undefined}
              data-affected={(affected >> i) & 1 ? true : undefined}
              data-flipped={pulse && (MASKS[pulse.at]! >> i) & 1 ? true : undefined}
              data-hint={hinted === i || undefined}
              data-solution={shownSolution?.has(i) || undefined}
              style={{ animationDelay: `${dist * 45}ms` }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
              onClick={() => tap(i)}
              disabled={done}
              aria-label={`Light ${i + 1}, ${on ? "on" : "off"}`}
            />
          );
        })}
      </div>
      <div className={s.footer}>
        {!done ? (
          <>
            <div className={s.tools}>
              <button type="button" className={s.ghostBtn} onClick={undo} disabled={history.length < 2}>
                Undo
              </button>
              <button type="button" className={s.ghostBtn} onClick={reset} disabled={history.length < 2}>
                Reset
              </button>
              <button type="button" className={s.ghostBtn} onClick={hint} disabled={hinted !== null}>
                Hint (−{HINT_COST})
              </button>
            </div>
            <button type="button" className={s.ghostBtn} onClick={giveUp}>
              Give up
            </button>
          </>
        ) : (
          <>
            <span className={s.note}>
              {res.solved
                ? res.moves <= res.par
                  ? `Lights out in ${res.moves}, right on par.`
                  : `Lights out in ${res.moves} taps. Par was ${res.par}.`
                : "Tap the marked lights (in any order) to clear it."}
            </span>
            <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < puzzles.length ? "Next board" : "See results"} →
            </button>
          </>
        )}
      </div>
      <p className={s.hint}>Order doesn&apos;t matter, and tapping the same light twice undoes it.</p>
    </div>
  );
}
