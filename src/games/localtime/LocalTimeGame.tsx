"use client";

import { type CSSProperties, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Scene } from "@/games/kit/Scene";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Moon, Sun } from "@/games/kit/SunMoon";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Clock, clockKey, createRounds, diffLabel, hhmm, type Place, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import s from "./LocalTime.module.css";

type Phase = "ask" | "reveal";
type SkyKind = "night" | "dawn" | "day" | "dusk";

const dayWord = (d: number) => (d > 0 ? "tomorrow" : d < 0 ? "yesterday" : "same day");
const skyAt = (min: number): SkyKind => (min < 5 * 60 || min >= 21 * 60 ? "night" : min < 8 * 60 ? "dawn" : min < 17 * 60 ? "day" : "dusk");
const isDark = (min: number) => min < 6 * 60 || min >= 18 * 60;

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

  useLayoutEffect(() => {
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
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;

  const streak = streakOf(answers, (x) => x.correct);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            <>What time is it in <b className={s.where}>{r.to.city}</b>?</>
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>
              {a?.picked ? "Not quite" : "Time's up"} · it&apos;s {hhmm(r.answer.min)}
              {r.answer.day ? `, ${dayWord(r.answer.day)}` : ""}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={s.pair} key={`s${index}`}>
        <Window place={r.from} at={r.at} />
        <Window place={r.to} at={a ? r.answer.min : null} from={r.at} diff={r.diff} day={r.answer.day} tone={a ? (a.correct ? "good" : "bad") : undefined} />
        <span className={s.diff} data-on={a ? "" : undefined} key={phase}>
          {a ? diffLabel(r.diff) : "? h"}
        </span>
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, n) => {
          const state = phase === "ask" ? "idle" : clockKey(o) === clockKey(r.answer) ? "answer" : a?.picked && clockKey(o) === clockKey(a.picked) ? "picked" : "dim";
          return (
            <button key={clockKey(o)} type="button" className={`${k.option} ${m.answer} ${s.opt}`} data-state={state} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + n * 60}ms` }}>
              <span className={`${k.keycap} ${m.cap}`}>{n + 1}</span>
              {isDark(o.min) ? <Moon className={s.icon} stars={false} /> : <Sun className={s.icon} />}
              <span className={s.optTime}>{hhmm(o.min)}</span>
              <span className={s.day} data-shift={o.day || undefined}>{dayWord(o.day)}</span>
              {state === "answer" && a?.correct && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
            </button>
          );
        })}
      </div>

      <div className={`${m.foot} ${s.foot}`} data-on={a ? "" : undefined}>
        <p className={k.hint}>
          {a ? `${r.to.city} is ${diffLabel(r.diff).slice(1)} ${r.diff > 0 ? "ahead of" : "behind"} ${r.from.city} today.` : "24-hour clock. Watch for the date line."}
        </p>
        {a && (
          <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * A window on a city: its sky at that hour, the sun or the moon where it stands, and a clock. With `at` null the hour
 * is a secret; when it comes out, the clock is wound from the first city's time to this one's and the sky turns with it.
 */
function Window({ place, at, from, diff = 0, day = 0, tone }: { place: Place; at: number | null; from?: number; diff?: number; day?: number; tone?: "good" | "bad" }) {
  const known = at !== null;
  const start = from ?? at ?? 0;
  const end = start + diff;
  const wound = { "--m0": `${start * 6}deg`, "--m1": `${end * 6}deg`, "--h0": `${start / 2}deg`, "--h1": `${end / 2}deg`, "--d0": `${start / 4}deg`, "--d1": `${end / 4}deg`, "--sun0": isDark(start) ? 0 : 1, "--sun1": isDark((end + 1440) % 1440) ? 0 : 1 } as CSSProperties;
  return (
    <div className={s.win} data-sky={known ? skyAt(at) : undefined} data-tone={tone} style={wound} data-wound={known && from !== undefined ? "" : undefined}>
      {known && (
        <div className={s.sky}>
          <div className={s.stars} />
        </div>
      )}
      <div className={s.face}>
        {known && (
          <div className={s.wheel} aria-hidden>
            <span className={s.sun}><Sun /></span>
            <span className={s.moon}><Moon stars={false} /></span>
          </div>
        )}
        <Clock night={known && isDark(at)} known={known} />
      </div>
      <div className={s.words}>
        <b className={s.city}>{place.city}</b>
        <span className={s.country}>
          {place.country}
          {known && day !== 0 && <span className={s.shift}>{dayWord(day)}</span>}
        </span>
        <span className={s.time}>{known ? hhmm(at) : "?"}</span>
      </div>
      {known && <Scene kind="city" className={s.town} />}
    </div>
  );
}

/** A wall clock with a thick rim: gold and cream by day, blue and indigo by night, like the two on the cover. */
function Clock({ night, known }: { night: boolean; known: boolean }) {
  const id = useId();
  const [rimA, rimB, rimLo, faceA, faceB, mark, hand, long] = !known
    ? ["#ffb469", "#de5a12", "#782a06", "#c4500c", "#8e3006", "#ffc58c", "#fff", "#fff"]
    : night
      ? ["#a9b4ff", "#5a55ee", "#2a2292", "#5046e2", "#33289e", "#c9ccff", "#fff", "#ffd257"]
      : ["#ffcb40", "#ee9412", "#7e3c04", "#fff1d2", "#ffc46a", "#8c4a12", "#4a2aa8", "#f0542a"];
  return (
    <svg viewBox="-84 -84 168 176" className={s.clock} aria-hidden>
      <defs>
        <linearGradient id={`${id}r`} x1="0.2" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor={rimA} />
          <stop offset="1" stopColor={rimB} />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={faceB} stopOpacity="0" />
          <stop offset="1" stopColor={faceB} stopOpacity={night || !known ? 1 : 0.65} />
        </linearGradient>
      </defs>
      <circle cy="8" r="82" fill={rimLo} />
      <circle r="82" fill={`url(#${id}r)`} />
      <circle r="80.6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" />
      <circle r="68" fill={rimLo} />
      <circle cy="1.6" r="66.4" fill={faceA} />
      <circle cy="1.6" r="66.4" fill={`url(#${id}f)`} />
      {Array.from({ length: 12 }, (_, n) =>
        n % 3 ? <line key={n} y1="-60" y2="-54" stroke={mark} strokeWidth="3" strokeLinecap="round" transform={`rotate(${n * 30})`} /> : null,
      )}
      {!known ? (
        <text y="23" className={s.what}>?</text>
      ) : (
        <>
          {[12, 3, 6, 9].map((n) => (
            <text key={n} x={Math.sin((n * Math.PI) / 6) * 51} y={-Math.cos((n * Math.PI) / 6) * 50 + 6.5} fill={mark} className={s.number}>{n}</text>
          ))}
          <g className={s.hour}><path d="M0 9V-27" stroke={hand} strokeWidth="10" strokeLinecap="round" /></g>
          <g className={s.minute}><path d="M0 12V-40" stroke={long} strokeWidth="6" strokeLinecap="round" /></g>
          <circle r="8.5" fill={rimLo} />
          <circle r="6.5" fill={`url(#${id}r)`} />
        </>
      )}
    </svg>
  );
}
