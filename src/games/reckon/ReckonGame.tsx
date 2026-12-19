"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { apply, createPuzzles, type Op, OPS, PUZZLE_MS, PUZZLES, type Result, scoreSolve } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Reckon.module.css";

interface Chip {
  id: number;
  value: number;
  /** made from a step (not one of the starting numbers) */
  made: boolean;
}
interface Step {
  chips: Chip[];
  line: string;
}

export function ReckonGame({ seed, onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [chips, setChips] = useState<Chip[]>(() => puzzles[0]!.numbers.map((value, id) => ({ id, value, made: false })));
  const [history, setHistory] = useState<Step[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [phase, setPhase] = useState<"play" | "solved" | "timeout">("play");
  const [results, setResults] = useState<Result[]>([]);
  const [bad, setBad] = useState<{ n: number; text: string } | null>(null);
  const resultsRef = useRef<Result[]>([]);
  const startAt = useRef(0);
  const gameStart = useRef(0);
  const nextId = useRef(100);
  const finished = useRef(false);
  const p = puzzles[index]!;

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Reset in the same render the puzzle changes, so the previous puzzle's chips never show under the new number.
  const [shown, setShown] = useState(p);
  if (shown !== p) {
    setShown(p);
    setChips(p.numbers.map((value, id) => ({ id, value, made: false })));
    setHistory([]);
    setSel(null);
    setOp(null);
    setPhase("play");
    phaseRef.current = "play";
  }

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    startAt.current = performance.now();
    const id = window.setTimeout(() => {
      // Only a puzzle still being played times out; a solved one waiting for "Next" doesn't add a miss.
      if (phaseRef.current !== "play") return;
      resultsRef.current = [...resultsRef.current, scoreSolve(null)];
      setResults(resultsRef.current);
      phaseRef.current = "timeout";
      setPhase("timeout");
    }, PUZZLE_MS);
    return () => window.clearTimeout(id);
  }, [index, p]);

  const tapChip = (id: number) => {
    if (phase !== "play") return;
    if (sel === null || op === null) {
      setSel(sel === id && op === null ? null : id);
      setOp(null);
      return;
    }
    if (id === sel) return;
    const a = chips.find((c) => c.id === sel)!;
    const b = chips.find((c) => c.id === id)!;
    const r = apply(a.value, op, b.value);
    if (r === null) {
      setBad({ n: performance.now(), text: op === "-" ? "Must stay above zero" : "Must divide evenly" });
      sfx.wrong();
      setOp(null);
      return;
    }
    const made: Chip = { id: nextId.current++, value: r, made: true };
    const nextChips = chips.flatMap((c) => (c.id === a.id ? [] : c.id === b.id ? [made] : [c]));
    setHistory([...history, { chips, line: `${a.value} ${op} ${b.value} = ${r}` }]);
    setChips(nextChips);
    setSel(made.id);
    setOp(null);
    if (r !== p.target) sfx.hit(history.length);
    if (r === p.target) {
      const res = scoreSolve(performance.now() - startAt.current);
      resultsRef.current = [...resultsRef.current, res];
      setResults(resultsRef.current);
      phaseRef.current = "solved";
      setPhase("solved");
    }
  };

  const undo = () => {
    if (phase !== "play" || !history.length) return;
    setChips(history[history.length - 1]!.chips);
    setHistory(history.slice(0, -1));
    sfx.back();
    setSel(null);
    setOp(null);
  };

  const next = useCallback(() => {
    if (index + 1 < PUZZLES) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.solved), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const giveUp = () => {
    if (phase !== "play") return;
    resultsRef.current = [...resultsRef.current, scoreSolve(null)];
    setResults(resultsRef.current);
    setPhase("timeout");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Op> = { "+": "+", "-": "-", "*": "×", x: "×", "/": "÷" };
      if (map[e.key] && sel !== null && phase === "play") setOp(map[e.key]!);
      if (e.key === "Backspace" || (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey))) undo();
      if (e.key === "Enter" && phase !== "play") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase !== "play" ? results[index] : undefined;
  const closest = chips.reduce((m, c) => (Math.abs(c.value - p.target) < Math.abs(m - p.target) ? c.value : m), chips[0]?.value ?? 0);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={PUZZLES}
        label="Puzzle"
        prompt={res ? res.solved ? <PointsLine points={res.points} parts={["200 solved", `${res.points - 200} speed`]} multiplier={1} /> : <span className={s.bad}><MissSound />Not this time</span> : "Make the target"}
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: PUZZLE_MS } : null}
      />

      <div className={s.target} data-phase={phase} key={`tg${index}`} data-testid="reckon-target">
        <span className="eyebrow">Target</span>
        <span className={`${s.targetNum} num`}>{p.target}</span>
        {phase === "play" && history.length > 0 && <span className={s.off}>{closest === p.target ? "" : `closest: ${closest} (${closest > p.target ? "+" : "−"}${Math.abs(closest - p.target)})`}</span>}
        {phase === "timeout" && <span className={s.off}>One way: {p.solution.join(" · ")}</span>}
      </div>

      <div className={s.chips} data-testid="reckon-chips">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            className={s.chip}
            data-sel={sel === c.id || undefined}
            data-made={c.made || undefined}
            data-hit={(phase === "solved" && c.value === p.target) || undefined}
            onClick={() => tapChip(c.id)}
            disabled={phase !== "play"}
            data-value={c.value}
            aria-label={`Number ${c.value}`}
          >
            <span className="num">{c.value}</span>
          </button>
        ))}
        {bad && (
          <span key={bad.n} className={s.toast}>
            {bad.text}
          </span>
        )}
      </div>

      <div className={s.ops}>
        {OPS.map((o) => (
          <button key={o} type="button" className={s.op} data-on={op === o || undefined} onClick={() => sel !== null && setOp(op === o ? null : o)} disabled={phase !== "play" || sel === null} aria-label={{ "+": "Plus", "-": "Minus", "×": "Times", "÷": "Divide" }[o]}>
            {o === "-" ? "−" : o}
          </button>
        ))}
      </div>

      <ol className={s.history} aria-label="Your steps">
        {history.map((h, k) => (
          <li key={k}>{h.line.replace("-", "−")}</li>
        ))}
      </ol>

      <div className={s.footer}>
        {phase === "play" ? (
          <>
            <span className={s.hint}>Tap a number, an operation, then another number.</span>
            <span className={s.btns}>
              <button type="button" className={s.ghost} onClick={undo} disabled={!history.length}>
                ↶ Undo
              </button>
              <button type="button" className={s.ghost} onClick={giveUp}>
                Give up
              </button>
            </span>
          </>
        ) : (
          <>
            <span className={s.hint}>{res?.solved ? `Solved in ${(res.ms / 1000).toFixed(1)} s` : "0 points for this one."}</span>
            <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < PUZZLES ? "Next puzzle" : "See results"} →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
