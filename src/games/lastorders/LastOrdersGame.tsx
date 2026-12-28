"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Cafe, GuestFigure, Hands, ItemIcon } from "./Art";
import { createRounds, type Item, ITEM_LABEL, LIVES, PLAN, perfectBonus, type Serve, scoreServe } from "./logic";
import s from "./LastOrders.module.css";

type Phase = "intro" | "order" | "gap" | "serve" | "feedback" | "bonus" | "over";
const INTRO_MS = 1300;
const orderMs = (per: number) => (per === 1 ? 1700 : 2500);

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
  const [bursts, burst] = useBursts(4);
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
      ms = INTRO_MS;
      go = () => {
        setStep(0);
        setPhase("order");
        sfx.pop();
      };
    } else if (phase === "order") {
      ms = orderMs(per);
      go = () => setPhase("gap");
    } else if (phase === "gap") {
      ms = 320;
      go = () => {
        if (step + 1 < round.guests.length) {
          setStep(step + 1);
          setPhase("order");
          sfx.pop();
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
          sfx.levelUp();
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
      if (sv.right) burst({ x: 58, y: 72, tone: sv.multiplier > 1.5 ? "great" : "good", sparks: 14, spread: 110 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, round, burst],
  );

  const toggle = useCallback(
    (item: Item) => {
      if (phase !== "serve") return;
      const next = picked.includes(item) ? picked.filter((x) => x !== item) : [...picked, item];
      setPicked(next);
      if (next.length >= per) serve(next);
      else sfx.toggle(next.length > picked.length);
    },
    [phase, picked, per, serve],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "serve" && n >= 1 && n <= round.menu.length) toggle(round.menu[n - 1]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, toggle, round.menu]);

  const score = sumPoints(serves) + bonuses.reduce((a, b) => a + b, 0);
  const last = serves[serves.length - 1];
  const serving = phase === "serve" || phase === "feedback";
  const ordering = phase === "order" || phase === "gap";
  const guest = ordering ? round.guests[step]! : serving ? guestAt(step) : null;
  const seat = `${ordering ? "o" : "s"}${ri}-${step}`;
  const leaves = phase === "gap" ? "order" : phase === "feedback" ? (last?.right ? "happy" : "sad") : undefined;
  const mood = phase === "feedback" ? (last?.right ? "happy" : "sad") : phase === "order" ? "talk" : "idle";

  let prompt: ReactNode = "Remember who orders what";
  if (phase === "intro") prompt = `${round.guests.length} guests · ${per === 1 ? "one item each" : "two items each"}`;
  else if (phase === "serve") prompt = per === 1 ? "What did they order?" : `Pick both items (${picked.length}/2)`;
  else if (phase === "feedback" && last) prompt = last.right ? <PointsLine points={last.points} parts={["100 served"]} multiplier={last.multiplier} /> : <Miss>Wrong order</Miss>;
  else if (phase === "bonus") prompt = <span className={s.good}>Perfect round +{bonuses[bonuses.length - 1]}</span>;
  else if (phase === "over") prompt = lives <= 0 ? "The café is closed" : "Last orders served!";

  return (
    <div className={s.game} data-testid="lastorders" data-phase={phase}>
      <GameHud round={ri + 1} rounds={rounds.length} prompt={prompt} score={score} timer={phase === "order" ? { key: `o${ri}-${step}`, ms: orderMs(per) } : null} lives={{ left: lives, total: LIVES }} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.room}`} data-phase={phase}>
          <Cafe />
          {guest && (
            // The guest stays the same element from arriving to leaving, so walking out follows on from walking in.
            <div key={seat} className={s.guest} data-leaves={leaves} data-testid={serving ? "lastorders-guest" : undefined} data-want={guest.wants.join(",")}>
              <GuestFigure shape={guest.shape} colour={guest.colour} mood={mood} className={s.body} />
              {phase !== "gap" && (
                <div className={`${toys.cream} ${s.bubble}`} data-says={phase === "order" ? "order" : phase === "serve" ? "ask" : last?.right ? "thanks" : "wrong"}>
                  <svg viewBox="0 0 40 30" className={s.tail} aria-hidden>
                    <path d="M40 0 Q26 22 2 29 Q12 16 12 0 Z" fill="#ffe3b4" />
                  </svg>
                  {phase === "serve" ? (
                    <span className={s.ask} aria-hidden>?</span>
                  ) : phase === "feedback" && last?.right ? (
                    <svg viewBox="0 0 100 100" className={s.heart} aria-hidden>
                      <path d="M50 88 C20 66 7 50 10 32 C13 14 38 8 50 28 C62 8 87 14 90 32 C93 50 80 66 50 88 Z" fill="#f03a55" />
                      <path d="M24 38 Q23 27 33 24" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
                    </svg>
                  ) : (
                    guest.wants.map((w) => (
                      <span key={w} className={s.order}>
                        <ItemIcon item={w} />
                        <b>{ITEM_LABEL[w]}</b>
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
          <div className={s.counter}>
            {serving && (
              <div className={s.served} aria-hidden>
                {Array.from({ length: per }, (_, n) => (
                  <span key={n} className={s.plate} data-wrong={(phase === "feedback" && picked[n] && !guest?.wants.includes(picked[n]!)) || undefined}>
                    {picked[n] && <ItemIcon item={picked[n]!} className={s.dish} />}
                  </span>
                ))}
              </div>
            )}
            {(ordering || serving) && (
              <span className={s.sign}>
                Guest {step + 1} of {round.guests.length}
              </span>
            )}
          </div>
          {guest && (
            <div key={`h${seat}`} className={s.guest} data-leaves={leaves} aria-hidden>
              <Hands colour={guest.colour} mood={mood} />
            </div>
          )}
          <Bursts bursts={bursts} />
          {phase === "intro" && (
            <BigTitle key={ri} ms={INTRO_MS} sub={per === 1 ? "One item each" : "Two items each"}>
              {round.guests.length} guests
            </BigTitle>
          )}
          {phase === "bonus" && (
            <BigTitle won sub="Perfect round">
              +{bonuses[bonuses.length - 1]}
            </BigTitle>
          )}
          {phase === "over" && <BigTitle sub={lives <= 0 ? "Three wrong orders" : "All rounds done"}>{serves.filter((x) => x.right).length} served</BigTitle>}
        </div>
        <div className={`${s.side} ${beside.roomy}`}>
          <div className={s.menu} data-active={serving || undefined} data-wide={round.menu.length === 7 || round.menu.length === 8 || undefined} aria-hidden={!serving || undefined}>
            {round.menu.map((item, n) => {
              const on = serving && picked.includes(item);
              const state = phase === "feedback" ? (guest?.wants.includes(item) ? "answer" : on ? "picked" : "dim") : on ? "on" : "idle";
              return (
                <button
                  key={item}
                  type="button"
                  className={`${k.tile} ${s.item}`}
                  data-item={item}
                  data-state={state}
                  data-tone={state === "answer" ? "good" : state === "picked" ? "bad" : undefined}
                  data-on={state === "on" || state === "answer" || undefined}
                  onClick={() => toggle(item)}
                  disabled={phase !== "serve"}
                  tabIndex={serving ? 0 : -1}
                  style={{ "--d": `${n * 32}ms` } as CSSProperties}
                >
                  <ItemIcon item={item} className={s.icon} />
                  <span className={s.itemLabel}>{ITEM_LABEL[item]}</span>
                  <span className={`${k.keycap} ${s.key}`}>{n + 1}</span>
                </button>
              );
            })}
          </div>
          <p className={`${k.hint} ${beside.hint}`}>
            They come back in a different order.<span className={k.keys}> Keys 1–{round.menu.length} work too.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
