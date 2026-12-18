"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { GuestFigure, ItemIcon } from "./Art";
import { createRounds, type Item, ITEM_LABEL, LIVES, PLAN, perfectBonus, type Serve, scoreServe } from "./logic";
import s from "./LastOrders.module.css";

type Phase = "intro" | "order" | "gap" | "serve" | "feedback" | "bonus" | "over";

export function LastOrdersGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [ri, setRi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Item[]>([]);
  const [serves, setServes] = useState<Serve[]>([]);
  const [bonuses, setBonuses] = useState<number[]>([]);
  const servesRef = useRef<Serve[]>([]);
  const roundStartServes = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const round = rounds[ri]!;
  const per = PLAN[ri]![1];
  const lives = LIVES - serves.filter((x) => !x.right).length;
  const guestAt = (p: number) => round.guests[round.serveOrder[p]!]!;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  // The timed parts: round card, guests ordering one by one, feedback, round bonus.
  useEffect(() => {
    let ms = 0;
    let go: () => void = () => {};
    if (phase === "intro") {
      ms = 1300;
      go = () => {
        setStep(0);
        setPhase("order");
      };
    } else if (phase === "order") {
      ms = per === 1 ? 1700 : 2500;
      go = () => setPhase("gap");
    } else if (phase === "gap") {
      ms = 320;
      go = () => {
        if (step + 1 < round.guests.length) {
          setStep(step + 1);
          setPhase("order");
        } else {
          roundStartServes.current = servesRef.current.length;
          setStep(0);
          setPicked([]);
          setPhase("serve");
        }
      };
    } else if (phase === "feedback") {
      const last = servesRef.current[servesRef.current.length - 1];
      ms = last?.right ? 750 : 1700;
      go = () => {
        const livesLeft = LIVES - servesRef.current.filter((x) => !x.right).length;
        if (livesLeft <= 0) return setPhase("over");
        if (step + 1 < round.guests.length) {
          setStep(step + 1);
          setPicked([]);
          setPhase("serve");
          return;
        }
        const clean = servesRef.current.slice(roundStartServes.current).every((x) => x.right);
        if (clean) {
          setBonuses((b) => [...b, perfectBonus(round.guests.length)]);
          setPhase("bonus");
        } else if (ri + 1 < rounds.length) {
          setRi(ri + 1);
          setPhase("intro");
        } else setPhase("over");
      };
    } else if (phase === "bonus") {
      ms = 1300;
      go = () => {
        if (ri + 1 < rounds.length) {
          setRi(ri + 1);
          setPhase("intro");
        } else setPhase("over");
      };
    } else if (phase === "over") {
      ms = 1500;
      go = () => {
        if (finished.current) return;
        finished.current = true;
        const all = servesRef.current;
        const bonus = bonuses.reduce((a, b) => a + b, 0);
        onFinish({
          score: sumPoints(all) + bonus,
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      };
    } else return;
    const id = window.setTimeout(go, ms);
    return () => window.clearTimeout(id);
  }, [phase, step, ri, per, round, rounds.length, bonuses, onFinish]);

  const serve = useCallback(
    (given: Item[]) => {
      const g = guestAt(step);
      const sv = scoreServe(g, given, streakOf(servesRef.current, (x) => x.right));
      servesRef.current = [...servesRef.current, sv];
      setServes(servesRef.current);
      setPhase("feedback");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, round],
  );

  const toggle = useCallback(
    (item: Item) => {
      if (phase !== "serve") return;
      const next = picked.includes(item) ? picked.filter((x) => x !== item) : [...picked, item];
      setPicked(next);
      if (next.length >= per) serve(next);
    },
    [phase, picked, per, serve],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "serve" && k >= 1 && k <= round.menu.length) toggle(round.menu[k - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, toggle, round.menu]);

  const score = sumPoints(serves) + bonuses.reduce((a, b) => a + b, 0);
  const last = serves[serves.length - 1];
  const serving = phase === "serve" || phase === "feedback";
  const guest = phase === "order" ? round.guests[step]! : serving ? guestAt(step) : null;

  let prompt: ReactNode = "Remember who orders what";
  if (phase === "intro") prompt = `${round.guests.length} guests · ${per === 1 ? "one item each" : "two items each"}`;
  else if (phase === "serve") prompt = per === 1 ? "What did they order?" : `Pick both items (${picked.length}/2)`;
  else if (phase === "feedback" && last)
    prompt = last.right ? (
      <PointsLine points={last.points} parts={["100 served"]} multiplier={last.multiplier} />
    ) : (
      <span className={s.bad}>
        <MissSound />
        Wrong order
      </span>
    );
  else if (phase === "bonus") prompt = <span className={s.good}>Perfect round +{bonuses[bonuses.length - 1]}</span>;
  else if (phase === "over") prompt = lives <= 0 ? "The café is closed" : "Last orders served!";

  return (
    <div className={s.game} data-testid="lastorders" data-phase={phase}>
      <GameHud round={ri + 1} rounds={rounds.length} prompt={prompt} score={score} timer={phase === "order" ? { key: `o${ri}-${step}`, ms: per === 1 ? 1700 : 2500 } : null} />
      <div className={s.lives} aria-label={`${lives} of ${LIVES} lives left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} data-on={k < lives || undefined} />
        ))}
      </div>
      <div className={s.stage} data-mode={serving ? "serve" : "order"}>
        {phase === "intro" && (
          <div className={s.card} key={`i${ri}`}>
            <span className={s.eyebrow}>Round {ri + 1}</span>
            <span className={s.big}>{round.guests.length} guests</span>
            <span className={s.sub}>{per === 1 ? "One item each" : "Two items each"}</span>
          </div>
        )}
        {guest && (phase === "order" || serving) && (
          <div
            className={s.guest}
            key={`${phase === "order" ? "o" : "s"}${ri}-${step}`}
            data-testid={serving ? "lastorders-guest" : undefined}
            data-want={guest.wants.join(",")}
          >
            <GuestFigure shape={guest.shape} colour={guest.colour} size={120} mood={phase === "feedback" ? (last?.right ? "happy" : "sad") : "idle"} />
            {phase === "order" && (
              <div className={s.bubble}>
                {guest.wants.map((w) => (
                  <span key={w} className={s.order}>
                    <ItemIcon item={w} size={44} />
                    <span>{ITEM_LABEL[w]}</span>
                  </span>
                ))}
              </div>
            )}
            {phase === "feedback" && !last?.right && (
              <div className={s.bubble} data-wrong>
                {guest.wants.map((w) => (
                  <span key={w} className={s.order}>
                    <ItemIcon item={w} size={36} />
                    <span>{ITEM_LABEL[w]}</span>
                  </span>
                ))}
              </div>
            )}
            {serving && <span className={s.queue}>Guest {step + 1} of {round.guests.length}</span>}
          </div>
        )}
        {phase === "gap" && <div className={s.door} aria-hidden />}
        {phase === "bonus" && (
          <div className={s.card} key="bonus">
            <span className={s.big}>Perfect round</span>
            <span className={s.sub}>+{bonuses[bonuses.length - 1]} bonus</span>
          </div>
        )}
        {phase === "over" && (
          <div className={s.card}>
            <span className={s.big}>{serves.filter((x) => x.right).length} served</span>
            <span className={s.sub}>{lives <= 0 ? "Three wrong orders" : "All rounds done"}</span>
          </div>
        )}
      </div>
      <div className={s.menu} data-active={phase === "serve" || undefined} aria-hidden={!serving || undefined}>
        {round.menu.map((item, k) => {
          const on = picked.includes(item);
          const state = phase === "feedback" ? (guest?.wants.includes(item) ? "answer" : on ? "picked" : "dim") : on ? "on" : "idle";
          return (
            <button key={item} type="button" className={s.item} data-item={item} data-state={state} onClick={() => toggle(item)} disabled={phase !== "serve"} tabIndex={serving ? 0 : -1}>
              <ItemIcon item={item} size={36} />
              <span className={s.itemLabel}>{ITEM_LABEL[item]}</span>
              <span className={s.key}>{k + 1}</span>
            </button>
          );
        })}
      </div>
      <p className={s.hint}>They come back in a different order. Keys 1–{round.menu.length} work too.</p>
    </div>
  );
}
