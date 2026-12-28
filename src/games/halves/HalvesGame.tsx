"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BOARD_MS, BOARDS, CLEAR_PER_SEC, createBoards, type Join, missed, pairOf, scoreJoin } from "./logic";
import s from "./Halves.module.css";

type Sel = { side: "L" | "R"; word: string } | null;
type Phase = "play" | "clear" | "timeout";
const RAINBOW = ["#ff5f76", "#ff9440", "#ffcb3a", "#35dd97", "#34bff0", "#a47cff"];

export function HalvesGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [index, setIndex] = useState(0);
  const b = boards[index]!;
  const [sel, setSel] = useState<Sel>(null);
  const [done, setDone] = useState<string[]>([]); // left halves joined on this board
  const [wrong, setWrong] = useState<{ n: number; l: string; r: string } | null>(null);
  const [joins, setJoins] = useState<Join[]>([]);
  const [phase, setPhase] = useState<Phase>("play");
  const [slip, setSlip] = useState(false); // a wrong try since the last join
  const joinsRef = useRef<Join[]>([]);
  const lastAt = useRef(0);
  const boardAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts();
  const rows = Math.max(b.lefts.length, b.rights.length);
  /** The row a half stands in, counted so that a shorter column sits in the middle. */
  const rowOf = (side: "L" | "R", word: string) => {
    const col = side === "L" ? b.lefts : b.rights;
    return col.indexOf(word) + (rows - col.length) / 2;
  };

  const record = (j: Join[]) => {
    joinsRef.current = [...joinsRef.current, ...j];
    setJoins(joinsRef.current);
  };

  const attempt = useCallback(
    (l: string, r: string) => {
      if (pairOf(b, l, r)) {
        const now = performance.now();
        const j = scoreJoin(l, r, now - lastAt.current, !slip, streakOf(joinsRef.current, (x) => x.clean));
        lastAt.current = now;
        const nextDone = [...done, l];
        if (nextDone.length === b.pairs.length) {
          const left = Math.max(0, BOARD_MS - (now - boardAt.current));
          j.clear = Math.round((left / 1000) * CLEAR_PER_SEC);
          j.points += Math.round(j.clear * j.multiplier);
          setPhase("clear");
          window.setTimeout(() => sfx.solved(), 250);
        }
        record([j]);
        const y = (((rowOf("L", l) + rowOf("R", r)) / 2 + 0.5) / rows) * 100;
        window.setTimeout(() => burst({ x: 50, y, tone: j.multiplier >= 1.3 ? "great" : "good", sparks: 14, spread: 92 }), 170);
        setDone(nextDone);
        setSlip(false);
        setWrong(null);
      } else {
        setWrong({ n: performance.now(), l, r });
        setSlip(true);
        sfx.wrong();
      }
      setSel(null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [b, done, slip],
  );

  const pick = useCallback(
    (side: "L" | "R", word: string) => {
      if (phase !== "play" || (side === "L" ? done.includes(word) : b.pairs.some(([l, r]) => r === word && done.includes(l)))) return;
      if (!sel || sel.side === side) {
        setSel(sel?.word === word ? null : { side, word });
        sfx.select(side === "L" ? 1 : 3);
        return;
      }
      if (side === "L") attempt(word, sel.word);
      else attempt(sel.word, word);
    },
    [phase, done, b, sel, attempt],
  );

  const timeUp = useCallback(() => {
    if (phase !== "play") return;
    record(b.pairs.filter(([l]) => !done.includes(l)).map(([l, r]) => missed(l + r)));
    setPhase("timeout");
    setSel(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, b, done]);
  const timeUpRef = useRef(timeUp);
  timeUpRef.current = timeUp;
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    boardAt.current = performance.now();
    lastAt.current = performance.now();
    const id = window.setTimeout(() => timeUpRef.current(), BOARD_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < BOARDS) {
      setDone([]);
      setSel(null);
      setWrong(null);
      setSlip(false);
      setPhase("play");
      setIndex(index + 1);
      scrollGameIntoView(root.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = joinsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  // A cleared board moves on by itself after the celebration.
  useEffect(() => {
    if (phase !== "clear") return;
    const id = window.setTimeout(next, 1700);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "play" && e.key === "Enter") next();
      if (e.key === "Escape") setSel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const last = joins[joins.length - 1];
  const madeHere = b.pairs.filter(([l]) => done.includes(l)).sort((x, y) => done.indexOf(x[0]) - done.indexOf(y[0]));
  let prompt: ReactNode = "Join the halves";
  if (phase === "timeout") prompt = <Miss>{`Time's up · ${b.pairs.length - done.length} left`}</Miss>;
  else if (wrong && phase === "play") prompt = <Miss key={wrong.n}>{`${wrong.l}${wrong.r} isn't a word`}</Miss>;
  else if (done.length && last && last.points > 0)
    prompt = <PointsLine points={last.points} parts={["100 join", `${last.speed} speed`, ...(last.clear ? [`${last.clear} clear`] : [])]} multiplier={last.multiplier} />;

  const rest = b.pairs.filter(([l]) => !done.includes(l));
  const slots = [...madeHere.map((p) => ({ p, kind: "made" })), ...rest.map((p) => ({ p, kind: phase === "timeout" ? "missed" : "empty" }))];

  const column = (side: "L" | "R") => {
    const words = side === "L" ? b.lefts : b.rights;
    return (
      <div className={s.col} data-side={side} style={{ gridTemplateRows: `${(rows - words.length) / 2}fr repeat(${words.length}, minmax(0, 1fr)) ${(rows - words.length) / 2}fr` }}>
        {words.map((w, i) => {
          const pair = b.pairs.find((p) => p[side === "L" ? 0 : 1] === w);
          const isDone = !!pair && done.includes(pair[0]);
          const isWrong = (side === "L" ? wrong?.l : wrong?.r) === w;
          // Joined halves fly to each other: each one half the way between their rows.
          const way = isDone ? (rowOf(side === "L" ? "R" : "L", pair[side === "L" ? 1 : 0]) - rowOf(side, w)) / 2 : 0;
          return (
            <div key={w} className={s.spot} data-side={side} style={{ gridRow: i + 2 }}>
              <div className={s.fly} data-done={isDone || undefined} style={{ ["--way" as string]: way }}>
                <button
                  key={isWrong ? `${w}${wrong!.n}` : w}
                  type="button"
                  className={s.piece}
                  data-side={side}
                  data-half={w}
                  data-sel={(sel?.side === side && sel.word === w) || undefined}
                  data-done={isDone || undefined}
                  data-wrong={isWrong || undefined}
                  onClick={() => pick(side, w)}
                  disabled={isDone || phase !== "play"}
                  style={{ animationDelay: `${i * 45 + (side === "R" ? 25 : 0)}ms` }}
                >
                  <span className={s.face} aria-hidden />
                  <span className={s.txt}>{w}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className={s.game} ref={root} data-testid="halves" data-phase={phase} data-pairs={b.pairs.map((p) => p.join(" ")).join(",")}>
      <GameHud round={index + 1} rounds={BOARDS} label="Board" prompt={prompt} score={sumPoints(joins)} timer={phase === "play" ? { key: `b${index}`, ms: BOARD_MS } : null} />

      <div className={`${k.duo} ${s.play}`}>
        <div className={`${k.stage} ${s.board}`} data-state={phase}>
          <svg className={s.rainbow} viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden>
            {RAINBOW.map((c, i) => (
              <path key={c} d={`M${30 + i * 15} 320 A${170 - i * 15} ${268 - i * 16} 0 0 1 ${370 - i * 15} 320`} stroke={c} pathLength={1} style={{ animationDelay: `${i * 40}ms` }} />
            ))}
          </svg>
          <div className={s.cols} key={`b${index}`}>
            {column("L")}
            {column("R")}
            <Bursts bursts={bursts} />
          </div>
          {phase === "clear" && <span className={s.cleared}>Board clear!</span>}
        </div>

        <div className={s.side}>
          <div className={s.made} aria-live="polite">
            {slots.map(({ p: [l, r], kind }) => (
              <span key={l} className={s.slot} data-kind={kind}>
                {kind !== "empty" && (
                  <span className={s.word} style={{ ["--len" as string]: l.length + r.length }}>
                    <span>{l}</span>
                    <span>{r}</span>
                  </span>
                )}
              </span>
            ))}
          </div>
          {phase === "timeout" ? (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < BOARDS ? "Next board" : "See results"} <span aria-hidden>→</span>
            </button>
          ) : (
            <p className={`${k.hint} ${s.hint}`}>Tap a half on the left, then the half on the right it joins. Some halves fit nothing.</p>
          )}
        </div>
      </div>
    </div>
  );
}
