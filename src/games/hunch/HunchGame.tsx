"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CLUES, createRounds, LADDER, ROUNDS, scoreRound, WRONG_COST } from "./logic";
import { Drawing, hueOf, KIND, pictureOf } from "./Picture";
import s from "./Hunch.module.css";

type Phase = "guess" | "done";
const cleanRun = (a: Answer) => a.won && a.wrong === 0;
/** From the hardest clue down to the one that gives it away. */
const CLUE_HUE: HueId[] = ["violet", "indigo", "blue", "teal", "green"];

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
  const [bursts, burst] = useBursts();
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
        burst({ x: 50, y: 18, tone: shown === 1 ? "great" : "good", sparks: 22, spread: 150 });
        return;
      }
      sfx.wrong();
      burst({ x: 86, y: 15, tone: "bad", label: `−${WRONG_COST}`, sparks: 0 });
      const next = [...crossed, name];
      setCrossed(next);
      if (shown >= CLUES) end(false, CLUES, next.length);
      else setShown(shown + 1);
    },
    [phase, crossed, r, shown, end, burst],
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
      const n = Number(e.key);
      if (phase === "guess" && n >= 1 && n <= r.board.length) call(r.board[n - 1]!);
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
  else if (a) prompt = <Miss>It was {r.answer}</Miss>;

  const picture = a ? pictureOf(r.kind, r.answer) : KIND[r.kind];
  const open = (i: number) => phase === "done" || i < shown;
  return (
    <div className={s.game} data-testid="hunch" data-phase={phase} data-answer={r.answer} data-clues={shown} data-round={index}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} wins={answers.map((x) => x.won)} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <div className={k.duo}>
        <section className={`${k.stage} ${s.board}`} key={`d${index}`} aria-label="Clues" data-state={a ? (a.won ? "right" : "wrong") : "ask"}>
          <span className={s.glow} aria-hidden />
          <header className={s.head}>
            <span className={s.lens} style={paint(hueOf(picture))} aria-hidden>
              <svg className={s.handle} viewBox="0 0 120 120">
                <path d="M84 84l24 24" stroke="#b85c22" strokeWidth="17" strokeLinecap="round" />
                <path d="M84 82l24 24" stroke="#ff9a2e" strokeWidth="14" strokeLinecap="round" />
              </svg>
              <span className={s.glass}>
                <Drawing key={picture} of={picture} className={s.drawing} />
              </span>
              <svg className={s.rim} viewBox="0 0 120 120">
                <circle cx="50" cy="52" r="43" fill="none" stroke="#d8740c" strokeWidth="9" />
                <circle cx="50" cy="50" r="43" fill="none" stroke="#ffc84e" strokeWidth="9" />
                <path d="M20 44a31 31 0 0 1 20-24" fill="none" stroke="#fff" strokeWidth="5.500" strokeLinecap="round" opacity="0.85" />
              </svg>
            </span>
            <span className={s.titles}>
              <span className={s.kind}>{r.kind}</span>
              <span className={s.who} key={phase} data-long={(a && r.answer.length > 16) || undefined}>
                {a ? r.answer : "Who or what am I?"}
              </span>
            </span>
          </header>
          <ol className={s.clues} data-few={(phase === "guess" && shown < 4) || undefined}>
            {r.clues.map((clue, i) => (
              <li
                key={i}
                className={s.clue}
                data-open={open(i) || undefined}
                data-now={(phase === "guess" && i === shown - 1) || (a?.won && i === a.clues - 1) || undefined}
                data-late={(phase === "done" && i >= shown) || undefined}
                data-testid={open(i) ? "hunch-clue" : undefined}
                style={{ ...paint(CLUE_HUE[i]!), animationDelay: phase === "done" ? `${(i - shown) * 70}ms` : undefined }}
              >
                <span className={`${s.step} num`}>{LADDER[i]}</span>
                {open(i) ? (
                  <span className={s.text}>{clue}</span>
                ) : (
                  <span className={s.locked}>
                    <span className="sr-only">Hidden clue</span>
                    <span aria-hidden>? ? ?</span>
                  </span>
                )}
              </li>
            ))}
          </ol>
          <Bursts bursts={bursts} />
        </section>

        <div>
          <div className={s.names} key={`b${index}`}>
            {r.board.map((name, n) => {
              const out = crossed.includes(name);
              const isAnswer = name === r.answer;
              const state = phase === "done" ? (isAnswer ? "answer" : out ? "picked" : "dim") : out ? "picked" : "idle";
              return (
                <button
                  key={name}
                  type="button"
                  className={`${k.option} ${s.card}`}
                  data-state={state}
                  data-missed={(isAnswer && a && !a.won) || undefined}
                  data-testid="hunch-card"
                  data-name={name}
                  disabled={phase !== "guess" || out}
                  onClick={() => call(name)}
                >
                  <span className={k.keycap}>{n + 1}</span>
                  <span className={s.name} data-long={name.length > 17 || undefined}>
                    {name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={s.actions}>
            {phase === "guess" ? (
              <button type="button" className={`${k.quiet} ${s.more}`} onClick={more} disabled={shown >= CLUES} data-testid="hunch-more">
                {shown >= CLUES ? (
                  "No more clues: make the call"
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <circle cx="10" cy="10" r="6.500" fill="none" stroke="#fff" strokeWidth="3" />
                      <path d="M15.500 15.500L21 21" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    Next clue<span className={`${s.worthNext} num`}>worth {Math.max(0, LADDER[shown]! - WRONG_COST * crossed.length)}</span>
                  </>
                )}
              </button>
            ) : (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next round" : "See results"}
              </button>
            )}
          </div>
          <p className={`${k.hint} ${k.keys} ${s.hint}`}>Keys 1–8 call a name, Space for the next clue, Enter goes on.</p>
        </div>
      </div>
    </div>
  );
}
