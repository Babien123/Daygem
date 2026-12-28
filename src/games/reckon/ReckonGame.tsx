"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { Orb } from "@/games/kit/Orb";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { apply, createPuzzles, type Op, OPS, PUZZLE_MS, PUZZLES, type Result, scoreSolve } from "./logic";
import s from "./Reckon.module.css";

interface Chip {
  id: number;
  value: number;
  /** its place on the board, 0 to 3 (two by two) */
  at: number;
  /** made from a step (not one of the starting numbers) */
  made: boolean;
}
interface Step {
  chips: Chip[];
  line: string;
}
/** A number on its way into the one it is combined with. */
interface Flight {
  n: number;
  chip: Chip;
  to: number;
}

const NAMES: Record<Op, string> = { "+": "Plus", "-": "Minus", "×": "Times", "÷": "Divide" };
const KEYS: Record<string, Op> = { "+": "+", "-": "-", "*": "×", x: "×", "/": "÷" };
/** Ice and pink meet, and make orchid. */
const hueOf = (c: Chip): HueId => (c.made ? "orchid" : c.at === 0 || c.at === 3 ? "ice" : "pink");
const row = (at: number) => Math.floor(at / 2);
const col = (at: number) => at % 2;
const place = (at: number): CSSProperties => ({ gridArea: `${row(at) + 1} / ${col(at) + 1}` });
const deal = (numbers: readonly number[]): Chip[] => numbers.map((value, i) => ({ id: i, value, at: i, made: false }));

export function ReckonGame({ seed, onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [chips, setChips] = useState<Chip[]>(() => deal(puzzles[0]!.numbers));
  const [history, setHistory] = useState<Step[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [phase, setPhase] = useState<"play" | "solved" | "timeout">("play");
  const [results, setResults] = useState<Result[]>([]);
  const [bad, setBad] = useState<{ n: number; text: string } | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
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
    setChips(deal(p.numbers));
    setHistory([]);
    setSel(null);
    setOp(null);
    setBad(null);
    setFlight(null);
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
      sfx.tap();
      return;
    }
    if (id === sel) return;
    const a = chips.find((c) => c.id === sel)!;
    const b = chips.find((c) => c.id === id)!;
    const r = apply(a.value, op, b.value);
    const n = performance.now();
    if (r === null) {
      setBad({ n, text: op === "-" ? "Must stay above zero" : "Must divide evenly" });
      sfx.wrong();
      setOp(null);
      return;
    }
    const made: Chip = { id: nextId.current++, value: r, at: b.at, made: true };
    const nextChips = chips.flatMap((c) => (c.id === a.id ? [] : c.id === b.id ? [made] : [c]));
    setHistory([...history, { chips, line: `${a.value} ${op} ${b.value} = ${r}` }]);
    setChips(nextChips);
    setFlight({ n, chip: a, to: b.at });
    setBad(null);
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
    setFlight(null);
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

  const pickOp = (o: Op) => {
    if (sel === null) return;
    setOp(op === o ? null : o);
    sfx.select(OPS.indexOf(o));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (KEYS[e.key] && sel !== null && phase === "play") setOp(KEYS[e.key]!);
      if (e.key === "Backspace" || (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey))) undo();
      if (e.key === "Enter" && phase !== "play") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase !== "play" ? results[index] : undefined;
  const closest = chips.reduce((m, c) => (Math.abs(c.value - p.target) < Math.abs(m - p.target) ? c.value : m), chips[0]?.value ?? 0);
  const off = closest - p.target;
  const isHit = (c: Chip) => phase === "solved" && c.value === p.target;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={PUZZLES}
        label="Puzzle"
        prompt={res ? res.solved ? <PointsLine points={res.points} parts={["200 solved", `${res.points - 200} speed`]} multiplier={1} /> : <Miss>Not this time</Miss> : history.length > 0 && off !== 0 ? `Closest: ${closest} (${off > 0 ? "+" : "−"}${Math.abs(off)})` : "Make the target"}
        score={sumPoints(results)}
        timer={phase === "play" ? { key: `t${index}`, ms: PUZZLE_MS } : null}
        wins={results.map((r) => r.solved)}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-phase={phase}>
          <div className={s.board}>
            <div className={s.target} data-phase={phase} key={`tg${index}`} data-testid="reckon-target">
              <span className={s.label}>{phase === "solved" ? "You made it" : "Target"}</span>
              <span className={`${s.targetNum} num`}>{p.target}</span>
            </div>

            <div className={s.chips} data-testid="reckon-chips" data-op={op !== null || undefined} data-phase={phase} key={`c${index}`}>
              {[0, 1, 2, 3].map((at) => (
                <span key={`h${at}`} className={s.hole} style={place(at)} aria-hidden />
              ))}
              {chips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`${k.tile} ${s.chip}`}
                  style={{ ...paint(isHit(c) ? "green" : hueOf(c)), ...place(c.at), ["--i" as string]: c.at, ["--cx" as string]: 0.5 - col(c.at), ["--cy" as string]: 0.5 - row(c.at) }}
                  data-sel={sel === c.id || undefined}
                  data-on={(phase === "play" && sel === c.id) || undefined}
                  data-made={c.made || undefined}
                  data-hit={isHit(c) || undefined}
                  data-dim={(phase !== "play" && !isHit(c)) || undefined}
                  data-len={String(c.value).length}
                  onClick={() => tapChip(c.id)}
                  disabled={phase !== "play"}
                  data-value={c.value}
                  aria-label={`Number ${c.value}`}
                >
                  <span className="num">{c.value}</span>
                </button>
              ))}
              {flight && (
                <span
                  key={flight.n}
                  className={`${k.tile} ${s.flight} num`}
                  style={{ ...paint(hueOf(flight.chip)), ...place(flight.chip.at), ["--dx" as string]: col(flight.to) - col(flight.chip.at), ["--dy" as string]: row(flight.to) - row(flight.chip.at) }}
                  data-len={String(flight.chip.value).length}
                  aria-hidden
                >
                  {flight.chip.value}
                </span>
              )}
              {flight && (
                <span className={s.clash} style={place(flight.to)}>
                  <Burst k={flight.n} big={phase === "solved"} color={phase === "solved" ? "#3fd494" : "#ffc845"} />
                </span>
              )}
              {op && (
                <span className={s.held} key={`o${op}`} aria-hidden>
                  <Orb hue="gold" label={op === "-" ? "−" : op} />
                </span>
              )}
              {bad && phase === "play" && (
                <span key={bad.n} className={s.toast}>
                  {bad.text}
                </span>
              )}
            </div>

            {phase === "timeout" ? (
              <ol className={s.way} aria-label="One way">
                <li className={s.wayLabel}>One way</li>
                {p.solution.map((line, i) => {
                  const [a, o, b, , r] = line.split(" ");
                  return (
                    <li key={line} style={{ ["--i" as string]: i }}>
                      <span className="num">{a}</span>
                      <Orb hue="gold" label={o === "-" ? "−" : o} className={s.wayOp} />
                      <span className="num">{b}</span>
                      <span>=</span>
                      <b className="num">{r}</b>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <ol className={s.steps} aria-label="Your steps">
                {history.map((h, i) => (
                  <li key={i}>{h.line.replace("-", "−")}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className={s.side}>
          <div className={s.ops} data-ready={(phase === "play" && sel !== null && op === null) || undefined}>
            {OPS.map((o, i) => (
              <button key={o} type="button" className={s.op} style={{ ["--i" as string]: i }} data-on={op === o || undefined} onClick={() => pickOp(o)} disabled={phase !== "play" || sel === null} aria-label={NAMES[o]}>
                <Orb hue={phase === "play" && sel !== null ? "gold" : "indigo"} label={o === "-" ? "−" : o} />
              </button>
            ))}
          </div>
          <div className={s.actions}>
            {phase === "play" ? (
              <Tools className={s.tools}>
                <Tool icon="undo" onClick={undo} disabled={!history.length}>
                  Undo
                </Tool>
                <Tool icon="flag" onClick={giveUp}>
                  Give up
                </Tool>
              </Tools>
            ) : (
              <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll}>
                {index + 1 < PUZZLES ? "Next puzzle" : "See results"} →
              </button>
            )}
          </div>
          <p className={`${k.hint} ${s.hint}`}>{phase === "play" ? "Tap a number, an operation, then another number." : res?.solved ? `Solved in ${(res.ms / 1000).toFixed(1)} s` : "0 points for this one."}</p>
        </div>
      </div>
    </div>
  );
}
