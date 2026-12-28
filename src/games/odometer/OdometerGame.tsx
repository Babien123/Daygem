"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Scene } from "@/games/kit/Scene";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createLegs, fits, hitPoints, reelAt, reelLength, WRONG_PENALTY } from "./logic";
import { Road } from "./Road";
import s from "./Odometer.module.css";

/** A tap this soon after the number changes still counts for the number before. */
const GRACE_MS = 160;

type Mark = "hit" | "miss" | "wrong" | null;
interface LegScore {
  points: number;
  hits: number;
  misses: number;
  wrongs: number;
}

/** One wheel of the counter. It always rolls forward, from the digit that was on it: 9 goes on to 0. */
function Drum({ digit, turn, blank, last }: { digit: number; turn: number; blank: boolean; last: boolean }) {
  const [shown, setShown] = useState({ digit, from: digit, turn });
  if (shown.turn !== turn) setShown({ digit, from: shown.digit, turn });
  return (
    <span className={s.drum} data-blank={blank || undefined} data-last={last || undefined}>
      {shown.turn !== 0 && (
        <span key={`o${shown.turn}`} className={s.out}>
          {shown.from}
        </span>
      )}
      <span key={shown.turn} className={s.in}>
        {shown.digit}
      </span>
    </span>
  );
}

export function OdometerGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const legs = useMemo(() => createLegs(seed, difficulty), [seed, difficulty]);
  const total = useMemo(() => reelLength(legs), [legs]);
  const [pos, setPos] = useState({ leg: 0, index: -1, done: false });
  const [elapsed, setElapsed] = useState(0);
  const [scores, setScores] = useState<LegScore[]>(() => legs.map(() => ({ points: 0, hits: 0, misses: 0, wrongs: 0 })));
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [streak, setStreak] = useState(0);
  const [shake, setShake] = useState(0);
  const [bursts, addBurst] = useBursts();
  const [pop, setPop] = useState<{ n: number; text: string; bad?: boolean } | null>(null);
  const scoresRef = useRef(scores);
  const marksRef = useRef<Record<string, Mark>>({});
  const streakRef = useRef(0);
  const posRef = useRef(pos);
  const changedAt = useRef(0);
  const startAt = useRef(0);
  const finished = useRef(false);
  const shownQuarter = useRef(-1);

  const setMark = (key: string, m: Mark) => {
    marksRef.current = { ...marksRef.current, [key]: m };
    setMarks(marksRef.current);
  };
  const addScore = (leg: number, f: (x: LegScore) => LegScore) => {
    scoresRef.current = scoresRef.current.map((x, i) => (i === leg ? f(x) : x));
    setScores(scoresRef.current);
  };
  const setStreakBoth = (v: number) => {
    streakRef.current = v;
    setStreak(v);
  };

  // The reel: time-based, so the speed is the same on every screen.
  useEffect(() => {
    startAt.current = performance.now();
    let raf = 0;
    const tick = () => {
      const t = Math.max(0, performance.now() - startAt.current);
      const at = reelAt(legs, t);
      const prev = posRef.current;
      if (at.leg !== prev.leg || at.index !== prev.index || at.done !== prev.done) {
        // Every number that fitted and rolled past untouched is a miss.
        const leg = legs[prev.leg]!;
        const lastIndex = at.leg === prev.leg && !at.done ? at.index : leg.values.length;
        for (let i = Math.max(0, prev.index); i < lastIndex; i++) {
          const key = `${prev.leg}:${i}`;
          if (leg.hits.includes(i) && !marksRef.current[key]) {
            setMark(key, "miss");
            addScore(prev.leg, (x) => ({ ...x, misses: x.misses + 1 }));
            setStreakBoth(0);
          }
        }
        if (at.index >= 0 && !at.done) sfx.tap();
        if (at.leg !== prev.leg && !at.done) sfx.whoosh();
        posRef.current = { leg: at.leg, index: at.index, done: at.done };
        changedAt.current = performance.now();
        setPos(posRef.current);
      }
      // The progress bar only needs a few updates a second (it eases between them in CSS).
      const quarter = Math.floor(t / 250);
      if (quarter !== shownQuarter.current) {
        shownQuarter.current = quarter;
        setElapsed(quarter * 250);
      }
      if (at.done) return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [legs]);

  useEffect(() => {
    if (!pos.done) return;
    sfx.timeUp();
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = scoresRef.current;
      onFinish({
        score: sumPoints(all.map((x) => ({ points: x.points, quality: 0 }))),
        rounds: all.map((x): RoundOutcome => ({ points: x.points, quality: Math.max(0, x.hits / Math.max(1, x.hits + x.misses + x.wrongs)) })),
        durationMs: Math.round(performance.now() - startAt.current),
        perfect: all.every((x) => x.misses === 0 && x.wrongs === 0),
      });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [pos.done, onFinish]);

  const hit = useCallback(() => {
    const at = posRef.current;
    if (at.done || at.index < 0) return;
    const leg = legs[at.leg]!;
    const since = performance.now() - changedAt.current;
    let index = at.index;
    // Just too late for the last number? It still counts, unless this one fits too.
    const prevKey = `${at.leg}:${index - 1}`;
    if (since < GRACE_MS && index > 0 && leg.hits.includes(index - 1) && !marksRef.current[prevKey] && !leg.hits.includes(index)) index -= 1;
    const key = `${at.leg}:${index}`;
    if (marksRef.current[key] === "hit") return;
    if (fits(leg.rule, leg.values[index]!)) {
      const react = index === at.index ? since : leg.intervalMs;
      const hp = hitPoints(react, leg.intervalMs, streakRef.current);
      setMark(key, "hit");
      addScore(at.leg, (x) => ({ ...x, points: x.points + hp.points, hits: x.hits + 1 }));
      setStreakBoth(streakRef.current + 1);
      sfx.correct(Math.min(4, streakRef.current - 1));
      addBurst({ x: 50, y: 50, tone: streakRef.current >= 5 ? "great" : "good", sparks: 14, spread: 120 });
      setPop((x) => ({ n: (x?.n ?? 0) + 1, text: `+${hp.points}` }));
    } else {
      if (marksRef.current[key] === "wrong") return;
      setMark(key, "wrong");
      addScore(at.leg, (x) => ({ ...x, points: Math.max(0, x.points - WRONG_PENALTY), wrongs: x.wrongs + 1 }));
      setStreakBoth(0);
      setShake((n) => n + 1);
      sfx.wrong();
      setPop((x) => ({ n: (x?.n ?? 0) + 1, text: `−${WRONG_PENALTY}`, bad: true }));
    }
  }, [legs, addBurst]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        hit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hit]);

  const leg = legs[pos.leg]!;
  const [rule, counting] = leg.label.split(" · ");
  const inGap = pos.index < 0 && !pos.done;
  const shownIndex = pos.done ? leg.values.length - 1 : Math.max(0, pos.index);
  const value = inGap ? leg.values[0]! : leg.values[shownIndex]!;
  const width = Math.max(2, String(leg.values[leg.values.length - 1]).length);
  const digits = String(value).padStart(width, "0").split("").map(Number);
  const lead = width - String(value).length;
  const key = `${pos.leg}:${shownIndex}`;
  const mark = inGap ? null : (marks[key] ?? null);
  const match = !inGap && !pos.done && fits(leg.rule, value);
  const history = inGap ? [] : leg.values.slice(Math.max(0, shownIndex - 6), shownIndex).map((v, i, arr) => ({ v, i: shownIndex - arr.length + i }));
  const score = sumPoints(scores.map((x) => ({ points: x.points, quality: 0 })));

  return (
    <div
      className={s.game}
      data-testid="odometer"
      data-phase={pos.done ? "done" : inGap ? "gap" : "run"}
      data-leg={pos.leg}
      data-value={value}
      data-match={match ? "1" : "0"}
      data-marked={mark ?? undefined}
    >
      <GameHud round={pos.leg + 1} rounds={legs.length} label="Leg" prompt={pos.done ? "That's the end of the road" : <ComboMeter streak={streak} multiplier={comboMultiplier(Math.max(0, streak - 1))} />} score={score} />
      <div className={`${k.stage} ${s.stage}`} data-mark={mark ?? undefined}>
        <span className={s.sun} aria-hidden />
        <Scene kind="hills" className={s.hills} />
        <div key={`r${pos.leg}`} className={s.rule} data-big={inGap || undefined}>
          <span>{inGap ? `Leg ${pos.leg + 1}` : "Hit on"}</span>
          <strong>{rule}</strong>
          {counting && <em>{counting}</em>}
        </div>
        <div className={s.gauge} style={{ ["--n" as string]: digits.length }}>
          <div key={shake} className={s.meter} data-shake={shake > 0 || undefined} data-gap={inGap || undefined} aria-live="off" aria-label={`Counter ${value}`}>
            {digits.map((d, i) => (
              <Drum key={digits.length - i} digit={d} turn={pos.leg * 100_000 + Math.floor(value / 10 ** (digits.length - 1 - i))} blank={i < lead} last={i === digits.length - 1} />
            ))}
          </div>
          <Bursts bursts={bursts} />
          {pop && (
            <span key={pop.n} className={s.pop} data-bad={pop.bad || undefined}>
              {pop.text}
            </span>
          )}
        </div>
        <div className={s.history} aria-hidden>
          {history.map(({ v, i }) => (
            <span key={`${pos.leg}-${i}`} className={`${s.past} num`} data-mark={marks[`${pos.leg}:${i}`] ?? undefined}>
              {v}
            </span>
          ))}
        </div>
        <Road at={Math.min(1, elapsed / total)} stopped={pos.done} />
      </div>
      <div className={s.foot}>
        <button
          type="button"
          className={`${k.next} ${s.hit}`}
          data-testid="odometer-hit"
          disabled={pos.done}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            e.preventDefault();
            hit();
          }}
          onClick={(e) => {
            if (e.detail === 0) hit();
          }}
        >
          Hit
          <span className={`${k.keys} ${s.key}`}>Space</span>
        </button>
      </div>
    </div>
  );
}
