"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Burst } from "@/games/kit/numbersKit";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Board } from "./Board";
import { bestCheckout, CHECKOUTS, checkoutMs, createCheckouts, type Dart, dartLabel, dartValue, type Result, scoreCheckout, throwDart } from "./logic";
import s from "./Checkout.module.css";

const BUST_MS = 950;
type Phase = "aim" | "bust" | "done";

export function CheckoutGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const targets = useMemo(() => createCheckouts(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = checkoutMs(difficulty);
  const [index, setIndex] = useState(0);
  const t = targets[index]!;
  const [darts, setDarts] = useState<Dart[]>([]);
  const [phase, setPhase] = useState<Phase>("aim");
  const [bustWhy, setBustWhy] = useState("");
  const [busts, setBusts] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [burst, setBurst] = useState(0);
  const resultsRef = useRef<Result[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const res = results.length > index ? results[index] : undefined;
  const left = darts.reduce((r, d) => r - dartValue(d), t.start);

  const finishRound = useCallback(
    (solved: boolean, used: number, b: number) => {
      if (resultsRef.current.length > index) return;
      const r = scoreCheckout(t, solved, performance.now() - shownAt.current, used, b, streakOf(resultsRef.current, (x) => x.solved && x.busts === 0), ROUND_MS);
      resultsRef.current = [...resultsRef.current, r];
      setResults(resultsRef.current);
      setPhase("done");
      if (solved) {
        setBurst((k) => k + 1);
        sfx.solved();
      }
    },
    [t, index, ROUND_MS],
  );
  const timeUp = useRef(() => {});
  timeUp.current = () => finishRound(false, darts.length, busts);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUp.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, ROUND_MS]);

  // A bust shows for a moment, then the visit starts over from the full score.
  useEffect(() => {
    if (phase !== "bust") return;
    const id = window.setTimeout(() => {
      if (resultsRef.current.length > index) return;
      setDarts([]);
      setPhase("aim");
    }, BUST_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const onThrow = (d: Dart) => {
    if (phase !== "aim" || res) return;
    const out = throwDart(left, d, darts.length);
    const next = [...darts, d];
    setDarts(next);
    if (out.outcome === "checkout") return finishRound(true, next.length, busts);
    if (out.outcome === "ok") {
      sfx.hit(next.length);
      return;
    }
    setBusts((b) => b + 1);
    setBustWhy(out.outcome === "spent" ? `${out.left} left after three darts` : out.left < 0 ? `${-out.left} too many` : out.left === 1 ? "Left on 1" : "Last dart wasn't a double");
    setPhase("bust");
    sfx.wrong();
  };

  const next = useCallback(() => {
    if (resultsRef.current.length <= index) return;
    if (index + 1 < CHECKOUTS) {
      setDarts([]);
      setBusts(0);
      setPhase("aim");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((r) => r.solved && r.busts === 0),
    });
  }, [index, onFinish]);

  const reveal = res && !res.solved ? bestCheckout(t.start) : null;
  const route = phase === "aim" && !res ? bestCheckout(left) : [];
  const slots = [0, 1, 2].map((k) => darts[k] ?? null);

  return (
    <div className={s.game} data-testid="checkout" data-phase={phase} data-round={index} data-left={left} data-route={route.map((d) => `${d.ring}${d.n}`).join(",")}>
      <GameHud
        round={index + 1}
        rounds={CHECKOUTS}
        label="Checkout"
        prompt={
          !res ? (
            phase === "bust" ? (
              <span className={s.bad}>Bust · {bustWhy}</span>
            ) : (
              `Finish ${t.start} on a double`
            )
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} checkout`, `${res.speed} speed`, ...(res.fewest ? ["100 fewest darts"] : []), ...(res.penalty ? [`−${res.penalty} busts`] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <span className={s.bad}>
              <MissSound />
              Time&apos;s up
            </span>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `c${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.top}>
        <div className={s.leftBox} data-state={res ? (res.solved ? "won" : "lost") : phase}>
          <span className="eyebrow">{res?.solved ? "Game shot" : "Left"}</span>
          <span key={`${index}-${left}-${phase}`} className={`${s.left} num`} data-testid="checkout-left">
            {res?.solved ? t.start : phase === "bust" ? "Bust" : left}
          </span>
        </div>
        <div className={s.slots} aria-label="Darts this visit">
          {slots.map((d, k) => (
            <span key={k} className={s.slot} data-on={d ? true : undefined} data-last={(d && k === darts.length - 1 && phase !== "aim") || undefined}>
              {d ? (
                <>
                  <b className="num">{dartLabel(d)}</b>
                  <small className="num">{dartValue(d)}</small>
                </>
              ) : (
                <i aria-hidden>·</i>
              )}
            </span>
          ))}
        </div>
      </div>
      <div className={s.boardWrap} key={`b${index}`}>
        <Burst k={burst} big />
        <Board onThrow={onThrow} disabled={phase !== "aim" || !!res} darts={darts} />
        {phase === "bust" && <span className={s.bustTag}>Bust</span>}
      </div>
      <div className={s.actions}>
        {!res ? (
          <span className={s.status}>
            {busts > 0 ? `${busts} bust${busts > 1 ? "s" : ""} · ` : ""}
            Fewest possible: {t.min} dart{t.min > 1 ? "s" : ""}
          </span>
        ) : (
          <>
            {reveal && (
              <span className={s.status}>
                One way: <b className="num">{reveal.map(dartLabel).join(" · ")}</b>
              </span>
            )}
            {res.solved && (
              <span className={s.status}>
                {res.darts} dart{res.darts > 1 ? "s" : ""}
                {res.fewest ? " · as few as possible" : ` · could be ${t.min}`}
              </span>
            )}
            <button type="button" className={s.primary} onClick={next} ref={focusNoScroll} data-testid="checkout-next">
              {index + 1 < CHECKOUTS ? "Next checkout" : "See results"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
