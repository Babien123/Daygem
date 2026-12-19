"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Clock, clockKey, createRounds, diffLabel, hhmm, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./LocalTime.module.css";

type Phase = "ask" | "reveal";

const dayWord = (d: number) => (d > 0 ? "tomorrow" : d < 0 ? "yesterday" : "same day");
const isNight = (min: number) => min < 6 * 60 || min >= 20 * 60;

function Face({ min, hidden, tone }: { min: number; hidden?: boolean; tone?: "good" | "bad" }) {
  const h = ((min / 60) % 12) * 30;
  const m = (min % 60) * 6;
  return (
    <svg viewBox="0 0 120 120" className={s.face} data-night={(!hidden && isNight(min)) || undefined} data-tone={tone} aria-hidden>
      <circle cx="60" cy="60" r="56" className={s.rim} />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6;
        return <line key={k} x1={60 + Math.sin(a) * 46} y1={60 - Math.cos(a) * 46} x2={60 + Math.sin(a) * 52} y2={60 - Math.cos(a) * 52} className={s.tick} data-major={k % 3 === 0 || undefined} />;
      })}
      {hidden ? (
        <text x="60" y="62" className={s.q} textAnchor="middle" dominantBaseline="middle">?</text>
      ) : (
        <>
          <line x1="60" y1="60" x2="60" y2="30" className={s.hour} style={{ transform: `rotate(${h}deg)` }} />
          <line x1="60" y1="60" x2="60" y2="16" className={s.minute} style={{ transform: `rotate(${m}deg)` }} />
          <circle cx="60" cy="60" r="4" className={s.hub} />
        </>
      )}
    </svg>
  );
}

export function LocalTimeGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const pick = useCallback(
    (c: Clock | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, c, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setPhase("ask");
  }, [index]);

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => pick(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, pick]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ perfect: all.every((a) => a.correct),
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            <>What time is it in <b>{r.to.city}</b>?</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.picked ? "Not quite" : "Time's up"} · it's {hhmm(r.answer.min)}{r.answer.day ? `, ${dayWord(r.answer.day)}` : ""}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streakOf(answers, (x) => x.correct)} multiplier={comboMultiplier(streakOf(answers, (x) => x.correct))} />

      <div className={s.stage} key={`s${index}`}>
        <div className={s.place}>
          <Face min={r.at} />
          <b className={s.city}>{r.from.city}</b>
          <span className={s.country}>{r.from.country}</span>
          <span className={`${s.time} num`}>{hhmm(r.at)}</span>
        </div>
        <div className={s.gap}>
          <span className={s.arrow}>→</span>
          <span className={`${s.diff} num`} data-on={phase === "reveal" || undefined}>{phase === "reveal" ? diffLabel(r.diff) : "? h"}</span>
        </div>
        <div className={s.place}>
          <Face min={r.answer.min} hidden={phase === "ask"} tone={a ? (a.correct ? "good" : "bad") : undefined} />
          <b className={s.city}>{r.to.city}</b>
          <span className={s.country}>{r.to.country}</span>
          <span className={`${s.time} num`}>{phase === "reveal" ? `${hhmm(r.answer.min)}${r.answer.day ? ` · ${dayWord(r.answer.day)}` : ""}` : "--:--"}</span>
        </div>
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, k) => {
          const state = phase === "ask" ? "idle" : clockKey(o) === clockKey(r.answer) ? "answer" : a?.picked && clockKey(o) === clockKey(a.picked) ? "picked" : "dim";
          return (
            <button key={clockKey(o)} type="button" className={s.opt} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${150 + k * 60}ms` }}>
              <span className={s.key}>{k + 1}</span>
              <span className={`${s.optTime} num`}>{hhmm(o.min)}</span>
              <span className={s.day} data-shift={o.day || undefined}>{dayWord(o.day)}</span>
              {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "ask" ? "24-hour clock. Watch for the date line." : `${r.to.city} is ${diffLabel(r.diff).replace("−", "").replace("+", "")} ${r.diff > 0 ? "ahead of" : "behind"} ${r.from.city} today.`}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
