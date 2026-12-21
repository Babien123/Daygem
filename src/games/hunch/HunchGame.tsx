"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter } from "@/games/kit/Juice";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CLUES, createRounds, LADDER, ROUNDS, scoreRound, WRONG_COST } from "./logic";
import s from "./Hunch.module.css";

type Phase = "guess" | "done";
const cleanRun = (a: Answer) => a.won && a.wrong === 0;

export function HunchGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [shown, setShown] = useState(1);
  const [crossed, setCrossed] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const end = useCallback(
    (won: boolean, clues: number, wrong: number) => {
      const a = scoreRound(won, clues, wrong, streakOf(answersRef.current, cleanRun));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("done");
    },
    [],
  );

  const call = useCallback(
    (name: string) => {
      if (phase !== "guess" || crossed.includes(name)) return;
      if (name === r.answer) {
        end(true, shown, crossed.length);
        return;
      }
      sfx.wrong();
      const next = [...crossed, name];
      setCrossed(next);
      if (shown >= CLUES) end(false, CLUES, next.length);
      else setShown(shown + 1);
    },
    [phase, crossed, r, shown, end],
  );

  const more = useCallback(() => {
    if (phase !== "guess" || shown >= CLUES) return;
    sfx.tap();
    setShown(shown + 1);
  }, [phase, shown]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setShown(1);
      setCrossed([]);
      setPhase("guess");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every(cleanRun), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = Number(e.key);
      if (phase === "guess" && k >= 1 && k <= r.board.length) call(r.board[k - 1]!);
      else if (phase === "guess" && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        more();
      } else if (phase === "done" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, r, call, more, next]);

  const a = phase === "done" ? answers[index] : undefined;
  const streak = streakOf(answers, cleanRun);
  const worth = Math.max(0, LADDER[shown - 1]! - WRONG_COST * crossed.length);

  let prompt: ReactNode = (
    <span>
      Which one? Call it now for <b className={s.worth}>{worth}</b>
    </span>
  );
  if (a?.won)
    prompt = (
      <PointsLine
        points={a.points}
        parts={[`${LADDER[a.clues - 1]} after ${a.clues} clue${a.clues > 1 ? "s" : ""}`, ...(a.wrong ? [`−${a.wrong * WRONG_COST} wrong calls`] : [])]}
        multiplier={a.multiplier}
        missText={`Got it, but the wrong calls ate the points`}
      />
    );
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        It was {r.answer}
      </span>
    );

  return (
    <div className={s.game} data-testid="hunch" data-phase={phase} data-answer={r.answer} data-clues={shown} data-round={index}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <section className={s.dossier} key={`d${index}`} aria-label="Clues">
        <header className={s.head}>
          <span className={s.kind}>{r.kind}</span>
          <span className={s.who}>Who or what am I?</span>
        </header>
        <ol className={s.clues}>
          {r.clues.map((clue, i) => {
            const open = phase === "done" || i < shown;
            return (
              <li key={i} className={s.clue} data-open={open || undefined} data-late={(phase === "done" && i >= shown) || undefined} data-testid={open ? "hunch-clue" : undefined}>
                <span className={s.step}>{LADDER[i]}</span>
                {open ? <span className={s.text}>{clue}</span> : <span className={s.locked} aria-label="Hidden clue" />}
              </li>
            );
          })}
        </ol>
      </section>
      <div className={s.board} key={`b${index}`}>
        {r.board.map((name, k) => {
          const out = crossed.includes(name);
          const isAnswer = name === r.answer;
          const state = phase === "done" ? (isAnswer ? (a?.won ? "found" : "answer") : out ? "out" : "dim") : out ? "out" : "idle";
          return (
            <button
              key={name}
              type="button"
              className={s.card}
              data-state={state}
              data-testid="hunch-card"
              data-name={name}
              disabled={phase !== "guess" || out}
              onClick={() => call(name)}
              style={{ animationDelay: `${k * 40}ms` }}
            >
              <span className={s.key}>{k + 1}</span>
              <span className={s.name}>{name}</span>
              {state === "found" && <KnowledgeBurst />}
            </button>
          );
        })}
      </div>
      <div className={s.actions}>
        {phase === "guess" ? (
          <button type="button" className={s.more} onClick={more} disabled={shown >= CLUES} data-testid="hunch-more">
            {shown >= CLUES ? "No more clues: make the call" : `Next clue · worth ${Math.max(0, LADDER[shown]! - WRONG_COST * crossed.length)}`}
          </button>
        ) : (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next round" : "See results"}
          </button>
        )}
      </div>
      <p className={s.hint}>Keys 1–8 call a name, Space for the next clue, Enter goes on.</p>
    </div>
  );
}
