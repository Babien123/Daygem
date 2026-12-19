"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, type Mirror, ROUNDS, scoreAnswer, sideOf } from "./logic";
import s from "./Reflect.module.css";

const PROMPT: Record<Mirror, string> = {
  v: "Mirror it across the line",
  h: "Mirror it across the line",
  d: "Mirror it across the diagonal",
  p: "Half-turn it round the dot",
};

export function ReflectGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [painted, setPainted] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const src = useMemo(() => new Set(r.source), [r]);
  const tgt = useMemo(() => new Set(r.target), [r]);
  const mine = useMemo(() => new Set(painted), [painted]);

  const check = useCallback(
    (timedOut: boolean) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, painted, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.perfect), timedOut);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      sfx.whoosh();
      if (timedOut) sfx.timeUp();
    },
    [phase, r, painted],
  );
  const checkRef = useRef(check);
  checkRef.current = check;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => checkRef.current(true), rounds[index]!.ms);
    return () => window.clearTimeout(id);
  }, [index, rounds]);

  const toggle = (c: number) => {
    if (phase !== "ask") return;
    const on = !mine.has(c);
    if (on) sfx.select(painted.length);
    else sfx.back();
    setPainted((p) => (on ? [...p, c] : p.filter((x) => x !== c)));
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPainted([]);
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      if (phase === "reveal") next();
      else if (painted.length) check(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next, check, painted.length]);

  const a = phase === "reveal" ? answers[index] : undefined;
  // The score line waits for the mirror to swing over.
  const [shown, setShown] = useState(-1);
  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(() => setShown(index), 650);
    return () => window.clearTimeout(id);
  }, [phase, index]);
  const showScore = a && shown === index;

  const cells = Array.from({ length: r.cols * r.rows }, (_, c) => c);
  const state = (c: number) => {
    const side = sideOf(r.mirror, r.cols, r.rows, c);
    if (side === "axis") return "axis";
    if (side === "source") return src.has(c) ? "shape" : "blank";
    if (phase === "ask") return mine.has(c) ? "paint" : "empty";
    if (tgt.has(c)) return mine.has(c) ? "hit" : "miss";
    return mine.has(c) ? "extra" : "empty";
  };

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Shape"
        prompt={
          phase === "ask" || !showScore ? (
            PROMPT[r.mirror]
          ) : a.perfect ? (
            <PointsLine points={a.points} parts={["100 perfect", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={a.points} parts={[`${a.hits} of ${r.target.length} right`, ...(a.extras ? [`${a.extras} extra`] : [])]} multiplier={1} missText={a.timedOut && !painted.length ? "Time's up" : `${a.hits} of ${r.target.length} right · +0`} />
          )
        }
        score={sumPoints(answers.slice(0, showScore ? index + 1 : index))}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />

      <div className={s.stage} data-result={showScore ? (a.perfect ? "perfect" : "off") : undefined}>
        <div
          key={`b${index}`}
          className={s.board}
          data-mirror={r.mirror}
          data-phase={phase}
          data-testid="reflect-board"
          style={{ ["--cols" as string]: r.cols, ["--rows" as string]: r.rows } as CSSProperties}
        >
          <div className={s.grid}>
            {cells.map((c) => {
              const st = state(c);
              const x = c % r.cols;
              const y = Math.floor(c / r.cols);
              const delay = { animationDelay: `${(x + y) * 25}ms` };
              if (st === "axis" || st === "shape" || st === "blank") return <span key={c} className={s.cell} data-state={st} data-cell={c} style={st === "shape" ? delay : undefined} />;
              return (
                <button
                  key={c}
                  type="button"
                  className={s.cell}
                  data-state={st}
                  data-cell={c}
                  data-target={tgt.has(c) || undefined}
                  onClick={() => toggle(c)}
                  disabled={phase !== "ask"}
                  aria-label={`Square ${x + 1}, ${y + 1}${mine.has(c) ? ", painted" : ""}`}
                  aria-pressed={mine.has(c)}
                />
              );
            })}
          </div>
          <span className={s.line} aria-hidden />
          {phase === "reveal" && (
            <div className={s.ghost} aria-hidden>
              {cells.map((c) => (
                <span key={c} className={s.ghostCell} data-on={src.has(c) || undefined} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={s.footer}>
        {phase === "ask" ? (
          <>
            <span className={s.count}>
              <b className="num">{painted.length}</b> painted
              <span className={s.dim}> · the shape has {r.source.length}</span>
            </span>
            <button type="button" className={s.primary} onClick={() => check(false)} disabled={!painted.length} data-testid="reflect-check">
              Check
            </button>
          </>
        ) : (
          <>
            <span className={s.count}>{a?.perfect ? "Spot on." : `${a?.misses} missed${a?.extras ? `, ${a.extras} extra` : ""}. Dashed squares show the way.`}</span>
            <button type="button" className={s.next} onClick={next} autoFocus>
              {index + 1 < ROUNDS ? "Next shape" : "See results"} →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
