"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { SolveBurst } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Coin, CoinDefs } from "./Coin";
import { type Answer, bestPayment, createPuzzle, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./ExactChange.module.css";

/** The widest a coin can be when `n` of them share a tray of w by h, `gap` apart. */
function coinSize(n: number, w: number, h: number, most: number): number {
  const gap = n > 20 ? 3 : 7;
  for (let size = most; size > 16; size -= 2) {
    const perRow = Math.max(1, Math.floor((w + gap) / (size + gap)));
    if (Math.ceil(n / perRow) * (size * 1.06 + gap) - gap <= h) return size;
  }
  return 16;
}

export function ExactChangeGame({ seed, onFinish }: GameViewProps) {
  const puzzle = useMemo(() => createPuzzle(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  /** What lies in the tray. The number of a coin tells it from others of its kind. */
  const [tray, setTray] = useState<{ no: number; c: number }[]>([]);
  const coinNo = useRef(0);
  const [trayRef, room] = useSize();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = puzzle.rounds[index]!;
  const total = tray.reduce((sum, { c }) => sum + c, 0);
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
      const no = ++coinNo.current;
      setTray((t) => [...t, { no, c }]);
      sfx.coin();
    },
    [phase],
  );
  const take = (no: number) => {
    if (phase !== "ask") return;
    setTray((t) => t.filter((x) => x.no !== no));
    sfx.back();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ask") {
        const n = Number(e.key);
        if (n >= 1 && n <= puzzle.coins.length) add(puzzle.coins[n - 1]!);
        else if (e.key === "Backspace") setTray((t) => t.slice(0, -1));
        else if (e.key === "Enter" && total === r.amount) pay(tray.length);
      } else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, add, pay, next, puzzle.coins, total, r.amount, tray.length]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const best = useMemo(() => bestPayment(puzzle.coins, r.amount), [puzzle.coins, r.amount]);
  const sorted = tray.map(({ c }) => c).sort((x, y) => y - x);
  const exact = total === r.amount;
  /** When there was a better way, the tray shows it. */
  const shown = a && !a.perfect ? best.map((c, i) => ({ no: -1 - i, c })) : tray;
  const most = room.w > 520 ? 150 : 96;
  const size = coinSize(shown.length, room.w, room.h, most);

  return (
    <div className={s.game}>
      <CoinDefs className={s.defs} />
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Fewest coins wins"
          ) : a?.used === null ? (
            <Miss>Time&apos;s up</Miss>
          ) : a?.perfect ? (
            <PointsLine points={a.points} parts={["100 fewest coins", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={a?.points ?? 0} parts={[`${a?.extra} extra coin${a?.extra === 1 ? "" : "s"}`]} multiplier={1} missText={`${a?.extra} extra coins · +0`} />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
        wins={answers.map((x) => x.perfect)}
      />

      <div className={k.duo}>
        <div
          className={`${k.stage} ${s.counter}`}
          key={`c${index}`}
          data-testid="exactchange-round"
          data-amount={r.amount}
          data-fewest={r.fewest}
          data-best={best.join(",")}
          data-result={a ? (a.perfect ? "perfect" : "off") : undefined}
          data-over={over || undefined}
          data-exact={exact || undefined}
        >
          <div className={s.price}>
            <span className={s.label}>Pay exactly</span>
            <b className="num">{r.amount}</b>
            <span className={`${s.total} num`}>
              {total} / {r.amount}
              {phase === "ask" && tray.length > 0 && ` · ${tray.length} coin${tray.length === 1 ? "" : "s"}`}
            </span>
          </div>
          <span className={s.groove} aria-hidden>
            <span style={{ transform: `scaleX(${Math.min(1, total / r.amount)})` }} />
          </span>
          <div className={s.tray} aria-label="Your coins" data-phase={phase}>
            <div className={s.pile} ref={trayRef} style={{ ["--size" as string]: `${size}px`, gap: shown.length > 20 ? 3 : 7 }}>
              {tray.length === 0 && phase === "ask" && (
                <span className={s.empty}>
                  <svg viewBox="0 0 100 100" aria-hidden>
                    <circle cx="50" cy="50" r="45" />
                    <circle cx="50" cy="50" r="33" />
                  </svg>
                  Tap the coins to pay
                </span>
              )}
              {room.w > 0 &&
                shown.map(({ no, c }, i) => (
                  <button key={no} type="button" className={s.small} onClick={() => take(no)} disabled={phase !== "ask"} aria-label={`Remove ${c}`} style={{ ["--i" as string]: i }}>
                    <Coin value={c} metal={puzzle.coins.indexOf(c)} />
                  </button>
                ))}
            </div>
            {phase === "reveal" && (
              <p className={s.reveal}>
                {a?.perfect ? (
                  `${sorted.join(" + ")} is as few as it gets.`
                ) : (
                  <>
                    Best: <b>{best.join(" + ")}</b> ({r.fewest} coin{r.fewest === 1 ? "" : "s"}).{r.trap ? " The biggest coin first was the trap." : ""}
                  </>
                )}
              </p>
            )}
          </div>
          {a?.perfect && <SolveBurst tone="perfect" word="Exact!" />}
        </div>

        <div className={s.side}>
          <div className={s.coins}>
            {puzzle.coins.map((c, i) => (
              <button key={c} type="button" className={s.coin} onClick={() => add(c)} disabled={phase !== "ask"} aria-label={`Coin ${c}`}>
                <Coin value={c} metal={i} pile={3} />
                <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
              </button>
            ))}
          </div>
          <div className={s.actions}>
            {phase === "ask" ? (
              <>
                <button type="button" className={`${k.quiet} ${s.clear}`} onClick={() => setTray([])} disabled={tray.length === 0}>
                  Clear
                </button>
                <button type="button" className={`${k.next} ${s.pay}`} onClick={() => pay(tray.length)} disabled={!exact}>
                  {over ? "Too much" : exact ? `Pay with ${tray.length} coin${tray.length === 1 ? "" : "s"}` : `${r.amount - total} to go`}
                </button>
              </>
            ) : (
              <button type="button" className={`${k.next} ${s.on}`} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next amount →" : "See results →"}
              </button>
            )}
          </div>
          <p className={`${k.hint} ${s.hint}`}>
            Tap a coin in the tray to take it back.<span className={k.keys}> Keys 1–⁠4 add coins, Backspace removes, Enter pays.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
