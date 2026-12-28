"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, useSteady } from "@/games/kit/logic-kit";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { White } from "@/games/kit/White";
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
  const side = useSteady(done);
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
              parts={res.solved ? ["200 solved", `${res.efficiency} par`, `${res.speed} speed${res.hints ? ` − ${res.hints * HINT_COST} hints` : ""}`] : []}
              multiplier={1}
              silent={res.solved}
              missText="Gave up · here's the shortest way"
            />
          ) : (
            "Turn every light off"
          )
        }
        score={sumPoints(results)}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div
            className={`${k.stage} ${s.board}`}
            data-testid="blackout-board"
            data-state={state}
            data-solved={res?.solved || undefined}
            data-size={N}
            style={{ ["--n" as string]: N }}
            onPointerLeave={() => setHover(null)}
          >
            {Array.from({ length: CELLS }, (_, i) => {
              const on = isOn(state, i);
              const flipped = pulse && (MASKS[pulse.at]! >> i) & 1;
              const dist = pulse ? Math.abs((pulse.at % N) - (i % N)) + Math.abs(Math.floor(pulse.at / N) - Math.floor(i / N)) : 0;
              return (
                <button
                  key={i}
                  type="button"
                  className={s.cell}
                  data-cell={i}
                  data-on={on || undefined}
                  data-affected={(affected >> i) & 1 ? true : undefined}
                  data-flipped={flipped ? pulse.k % 2 : undefined}
                  data-hint={hinted === i || undefined}
                  data-solution={shownSolution?.has(i) || undefined}
                  style={{ ["--dist" as string]: dist }}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                  onClick={() => tap(i)}
                  disabled={done}
                  aria-label={`Light ${i + 1}, ${on ? "on" : "off"}`}
                >
                  <span className={s.key}>
                    <span className={s.lit} />
                    <span className={s.bulb}>
                      <White className={s.hot} />
                    </span>
                  </span>
                  {pulse?.at === i && !done && <span key={pulse.k} className={s.wave} />}
                </button>
              );
            })}
            {res?.solved && <SolveBurst word="Lights out" tone={res.moves <= res.par && !res.hints ? "perfect" : "good"} />}
          </div>
        </div>
        <div className={lk.side} ref={side}>
          <div className={lk.facts}>
            <span className={lk.fact}>
              <span className={lk.pips} aria-hidden>
                {Array.from({ length: Math.max(p.par, Math.min(presses.length, p.par + 3)) }, (_, i) => (
                  <i key={i} data-on={i >= presses.length ? undefined : i >= p.par ? "over" : true} />
                ))}
              </span>
              <span>
                <b data-testid="blackout-moves">{presses.length}</b> {presses.length === 1 ? "tap" : "taps"}, par {p.par}
              </span>
            </span>
            <span className={lk.fact}>
              <i className={s.glow} data-out={lit === 0 || undefined} aria-hidden />
              <span>
                <b>{lit}</b> lit
              </span>
            </span>
          </div>
          {!done ? (
            <>
              <Tools>
                <Tool icon="undo" onClick={undo} disabled={history.length < 2}>
                  Undo
                </Tool>
                <Tool icon="reset" onClick={reset} disabled={history.length < 2}>
                  Reset
                </Tool>
                <Tool icon="hint" onClick={hint} disabled={hinted !== null} cost={HINT_COST}>
                  Hint
                </Tool>
                <Tool icon="flag" onClick={giveUp}>
                  Give up
                </Tool>
              </Tools>
              <p className={k.hint}>A tap flips a light and the ones beside it. Order doesn&apos;t matter, and the same tap twice undoes it.</p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>
                {res.solved
                  ? res.moves <= res.par
                    ? `Lights out in ${res.moves}, right on par.`
                    : `Lights out in ${res.moves} taps. Par was ${res.par}.`
                  : "Tap the marked lights (in any order) to clear it."}
              </p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < puzzles.length ? "Next board" : "See results"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
