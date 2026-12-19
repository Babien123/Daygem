"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, bestPayment, createPuzzle, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./ExactChange.module.css";

export function ExactChangeGame({ seed, onFinish }: GameViewProps) {
  const puzzle = useMemo(() => createPuzzle(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [tray, setTray] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = puzzle.rounds[index]!;
  const total = tray.reduce((a, b) => a + b, 0);
  const over = total > r.amount;

  const pay = useCallback(
    (used: number | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, used, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.perfect));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  const payRef = useRef(pay);
  payRef.current = pay;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => payRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setTray([]);
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  const add = useCallback(
    (c: number) => {
      if (phase !== "ask") return;
      setTray((t) => [...t, c]);
    },
    [phase],
  );
  const removeAt = (k: number) => phase === "ask" && setTray((t) => t.filter((_, j) => j !== k));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ask") {
        const k = Number(e.key);
        if (k >= 1 && k <= puzzle.coins.length) add(puzzle.coins[k - 1]!);
        else if (e.key === "Backspace") setTray((t) => t.slice(0, -1));
        else if (e.key === "Enter" && total === r.amount) pay(tray.length);
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, add, pay, next, puzzle.coins, total, r.amount, tray.length]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const best = useMemo(() => bestPayment(puzzle.coins, r.amount), [puzzle.coins, r.amount]);
  const sorted = [...tray].sort((x, y) => y - x);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Fewest coins wins"
          ) : a?.used === null ? (
            <span className={s.bad}><MissSound />Time&apos;s up</span>
          ) : a?.perfect ? (
            <PointsLine points={a.points} parts={["100 fewest coins", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={a?.points ?? 0} parts={[`${a?.extra} extra coin${a?.extra === 1 ? "" : "s"}`]} multiplier={1} missText={`${a?.extra} extra coins · +0`} />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.counter} key={`c${index}`} data-testid="exactchange-round" data-amount={r.amount} data-fewest={r.fewest} data-best={best.join(",")} data-result={a ? (a.perfect ? "perfect" : "off") : undefined}>
        <span className={s.label}>Pay exactly</span>
        <span className={`${s.amount} num`}>{r.amount}</span>
        <div className={s.tray} aria-label="Your coins">
          {tray.length === 0 && phase === "ask" && <span className={s.empty}>Tap coins below</span>}
          {tray.map((c, k) => (
            <button key={`${k}-${c}`} type="button" className={s.small} onClick={() => removeAt(k)} disabled={phase !== "ask"} aria-label={`Remove ${c}`}>
              {c}
            </button>
          ))}
        </div>
        <span className={`${s.total} num`} data-over={over || undefined} data-exact={total === r.amount || undefined}>
          {total} / {r.amount}
          {phase === "ask" && tray.length > 0 && ` · ${tray.length} coin${tray.length === 1 ? "" : "s"}`}
        </span>
        {phase === "reveal" && (
          <div className={s.reveal}>
            {a?.perfect ? (
              <span>
                Perfect. {sorted.join(" + ")} is as few as it gets.
              </span>
            ) : (
              <span>
                Best: <b>{best.join(" + ")}</b> ({r.fewest} coin{r.fewest === 1 ? "" : "s"}).{r.trap ? " The biggest coin first was the trap." : ""}
              </span>
            )}
          </div>
        )}
      </div>
      <div className={s.coins}>
        {puzzle.coins.map((c, k) => (
          <button key={c} type="button" className={s.coin} onClick={() => add(c)} disabled={phase !== "ask"} aria-label={`Coin ${c}`}>
            <span className={`${s.face} num`}>{c}</span>
            <span className={s.key}>{k + 1}</span>
          </button>
        ))}
      </div>
      <div className={s.actions}>
        {phase === "ask" ? (
          <>
            <button type="button" className={s.ghost} onClick={() => setTray([])} disabled={tray.length === 0}>
              Clear
            </button>
            <button type="button" className={s.primary} onClick={() => pay(tray.length)} disabled={total !== r.amount}>
              {over ? "Too much" : total === r.amount ? `Pay with ${tray.length} coin${tray.length === 1 ? "" : "s"}` : `${r.amount - total} to go`}
            </button>
          </>
        ) : (
          <button type="button" className={s.primary} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next amount" : "See results"}
          </button>
        )}
      </div>
      <p className={s.hint}>Tap a coin in the tray to take it back. Keys 1–4 add coins, Backspace removes, Enter pays.</p>
    </div>
  );
}
