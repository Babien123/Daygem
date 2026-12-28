"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst } from "@/games/kit/logic-kit";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import { paint } from "@/components/play/palette";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Board, DartArt, type Thrown } from "./Board";
import { bestCheckout, CHECKOUTS, checkoutMs, createCheckouts, dartLabel, dartValue, type Result, scoreCheckout, throwDart } from "./logic";
import s from "./Checkout.module.css";

const BUST_MS = 950;
type Phase = "aim" | "bust" | "done";

export function CheckoutGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const targets = useMemo(() => createCheckouts(seed, difficulty), [seed, difficulty]);
  const ROUND_MS = checkoutMs(difficulty);
  const [index, setIndex] = useState(0);
  const t = targets[index]!;
  const [darts, setDarts] = useState<Thrown[]>([]);
  const [phase, setPhase] = useState<Phase>("aim");
  const [bustWhy, setBustWhy] = useState("");
  const [busts, setBusts] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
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
      if (solved) sfx.solved();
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

  const onThrow = (d: Thrown) => {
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
  const state = res ? (res.solved ? "won" : "lost") : phase;

  return (
    <div className={s.game} data-testid="checkout" data-phase={phase} data-round={index} data-left={left} data-route={route.map((d) => `${d.ring}${d.n}`).join(",")}>
      <GameHud
        round={index + 1}
        rounds={CHECKOUTS}
        label="Checkout"
        prompt={
          !res ? (
            phase === "bust" ? (
              <Miss silent>Bust · {bustWhy}</Miss>
            ) : (
              `Finish ${t.start} on a double`
            )
          ) : res.solved ? (
            <PointsLine points={res.points} parts={[`${res.base} finish`, `${res.speed} speed${res.penalty ? ` − ${res.penalty} busts` : ""}`, ...(res.fewest ? ["100 fewest"] : [])]} multiplier={res.multiplier} silent />
          ) : (
            <Miss>Time&apos;s up</Miss>
          )
        }
        score={sumPoints(results)}
        timer={!res ? { key: `c${index}`, ms: ROUND_MS } : null}
        wins={results.map((x) => x.solved)}
      />

      <div className={`${k.duo} ${s.duo}`}>
        <div className={k.fit} style={{ ["--ratio" as string]: 204 / 208 }}>
          <div className={s.wall} key={index} data-state={state}>
            <Board onThrow={onThrow} disabled={phase !== "aim" || !!res} darts={darts} phase={state} show={reveal} />
            {phase === "bust" && <span className={s.bust}>Bust</span>}
            {res?.solved && <SolveBurst tone={res.fewest && !res.busts ? "perfect" : "good"} word="Checkout!" />}
          </div>
        </div>

        <div className={s.side}>
          <div className={s.top}>
            <div className={s.left} data-state={state}>
              <span>{res?.solved ? "Game shot" : "Left"}</span>
              <b key={`${index}-${left}-${phase}`} className="num" data-testid="checkout-left">
                {res?.solved ? t.start : phase === "bust" ? "Bust" : left}
              </b>
            </div>
            <div className={s.slots} aria-label="Darts this visit">
              {[0, 1, 2].map((i) => {
                const d = darts[i];
                return d ? (
                  <span key={`d${i}`} className={`${k.tile} ${s.hit}`} style={paint(d.ring === "S" ? "orange" : d.ring === "D" ? "green" : "ruby")}>
                    <b className="num">{dartLabel(d)}</b>
                    <small className="num">{dartValue(d)}</small>
                  </span>
                ) : (
                  <span key={`s${i}`} className={`${k.slot} ${s.slot}`}>
                    <svg viewBox="-5 -33 36 36" aria-hidden>
                      <DartArt />
                    </svg>
                  </span>
                );
              })}
            </div>
          </div>
          <div className={s.actions}>
            {!res ? (
              <p className={k.hint}>
                {busts > 0 ? `${busts} bust${busts > 1 ? "s" : ""} · ` : ""}
                Fewest possible: {t.min} dart{t.min > 1 ? "s" : ""}
              </p>
            ) : (
              <>
                <p className={`${lk.told} ${s.told}`}>
                  {reveal ? (
                    <>
                      One way: <b className="num">{reveal.map(dartLabel).join(" · ")}</b>
                    </>
                  ) : (
                    `${res.darts} dart${res.darts > 1 ? "s" : ""}${res.fewest ? ", as few as possible" : `, could be ${t.min}`}`
                  )}
                </p>
                <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="checkout-next">
                  {index + 1 < CHECKOUTS ? "Next checkout →" : "See results →"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
