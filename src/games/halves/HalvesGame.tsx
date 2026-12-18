"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BOARD_MS, BOARDS, CLEAR_PER_SEC, createBoards, type Join, missed, pairOf, scoreJoin } from "./logic";
import s from "./Halves.module.css";

type Sel = { side: "L" | "R"; word: string } | null;
type Phase = "play" | "clear" | "timeout";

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
  let prompt: ReactNode = <span className={s.ask}>Join the halves</span>;
  if (phase === "timeout")
    prompt = (
      <span className={s.bad}>
        <MissSound />
        Time's up · {b.pairs.length - done.length} left
      </span>
    );
  else if (wrong && phase === "play") prompt = <span className={s.bad} key={wrong.n}><MissSound />{`${wrong.l}${wrong.r} isn't a word`}</span>;
  else if (done.length && last && last.points > 0)
    prompt = <PointsLine points={last.points} parts={["100 join", `${last.speed} speed`, ...(last.clear ? [`${last.clear} clear`] : [])]} multiplier={last.multiplier} />;

  const rest = b.pairs.filter(([l]) => !done.includes(l));
  const slots = [...madeHere.map((p) => ({ p, kind: "made" })), ...rest.map((p) => ({ p, kind: phase === "timeout" ? "missed" : "empty" }))];
  const doneRight = new Set(b.pairs.filter(([l]) => done.includes(l)).map(([, r]) => r));

  return (
    <div className={s.game} ref={root} data-testid="halves" data-phase={phase} data-pairs={b.pairs.map((p) => p.join(" ")).join(",")}>
      <GameHud round={index + 1} rounds={BOARDS} label="Board" prompt={prompt} score={sumPoints(joins)} timer={phase === "play" ? { key: `b${index}`, ms: BOARD_MS } : null} />

      <div className={s.made} aria-live="polite">
        {slots.map(({ p: [l, r], kind }) => (
          <span key={l} className={s.slot} data-kind={kind}>
            {kind !== "empty" && (
              <span className={s.word}>
                <span>{l}</span>
                <span className={s.joint} />
                <span>{r}</span>
              </span>
            )}
          </span>
        ))}
      </div>

      <div className={s.board} key={`b${index}`} data-state={phase}>
        <div className={s.col} data-side="L">
          {b.lefts.map((w, k) => {
            const isDone = done.includes(w);
            return (
              <button
                key={wrong?.l === w ? `${w}${wrong.n}` : w}
                type="button"
                className={s.piece}
                data-side="L"
                data-half={w}
                data-sel={sel?.side === "L" && sel.word === w ? true : undefined}
                data-done={isDone || undefined}
                data-wrong={wrong?.l === w || undefined}
                onClick={() => pick("L", w)}
                disabled={isDone || phase !== "play"}
                style={{ animationDelay: `${k * 45}ms` }}
              >
                <span className={s.txt}>{w}</span>
              </button>
            );
          })}
        </div>
        <div className={s.col} data-side="R">
          {b.rights.map((w, k) => {
            const isDone = doneRight.has(w);
            return (
              <button
                key={wrong?.r === w ? `${w}${wrong.n}` : w}
                type="button"
                className={s.piece}
                data-side="R"
                data-half={w}
                data-sel={sel?.side === "R" && sel.word === w ? true : undefined}
                data-done={isDone || undefined}
                data-wrong={wrong?.r === w || undefined}
                onClick={() => pick("R", w)}
                disabled={isDone || phase !== "play"}
                style={{ animationDelay: `${k * 45 + 25}ms` }}
              >
                <span className={s.txt}>{w}</span>
              </button>
            );
          })}
        </div>
        {phase === "clear" && (
          <div className={s.cleared} aria-hidden>
            <span>Board clear!</span>
          </div>
        )}
      </div>

      {phase === "timeout" ? (
        <button type="button" className={s.primary} onClick={next} autoFocus>
          {index + 1 < BOARDS ? "Next board" : "See results"}
        </button>
      ) : (
        <p className={s.hint}>Tap a half on the left, then the half on the right it joins. Some halves fit nothing.</p>
      )}
    </div>
  );
}
