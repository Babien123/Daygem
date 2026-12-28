"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, CITY_MS, COUNTRY_MS, createRounds, ROUNDS, scoreRound } from "./logic";
import { Postcard, Stamp } from "./Postcard";
import { Sight, sightOf } from "./Sight";
import s from "./Landmarks.module.css";

type Phase = "country" | "city" | "reveal";

const clean = (x: Answer) => x.right && (x.cityRight || x.city === null);

export function LandmarksGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("country");
  const [country, setCountry] = useState<{ name: string | null; ms: number } | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const lm = r.landmark;

  const finishRound = useCallback(
    (c: { name: string | null; ms: number }, city: string | null) => {
      const a = scoreRound(r, c.name, c.ms, city, streakOf(answersRef.current, clean));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.right) burst({ x: 50, y: 42, tone: a.cityRight || a.city === null ? "great" : "good", sparks: 26, spread: 170 });
    },
    [r, burst],
  );

  const chooseCountry = useCallback(
    (name: string | null) => {
      if (phase !== "country") return;
      const c = { name, ms: performance.now() - shownAt.current };
      setCountry(c);
      if (name === lm.country && r.cities.length) {
        sfx.hit(2);
        setPhase("city");
      } else finishRound(c, null);
    },
    [phase, lm, r, finishRound],
  );

  const chooseCity = useCallback(
    (city: string | null) => {
      if (phase !== "city" || !country) return;
      // A skipped (timed-out) city still counts as asked, so the combo breaks.
      finishRound(country, city ?? "");
    },
    [phase, country, finishRound],
  );

  const countryRef = useRef(chooseCountry);
  countryRef.current = chooseCountry;
  const cityRef = useRef(chooseCity);
  cityRef.current = chooseCity;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => countryRef.current(null), COUNTRY_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  useEffect(() => {
    if (phase !== "city") return;
    const id = window.setTimeout(() => cityRef.current(null), CITY_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setCountry(null);
      setPhase("country");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const a = answersRef.current[index];
    const id = window.setTimeout(next, a?.right ? 1700 : 2700);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "country" && n >= 1 && n <= 4) chooseCountry(r.countries[n - 1]!);
      else if (phase === "city" && n >= 1 && n <= 3) chooseCity(r.cities[n - 1]!);
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chooseCountry, chooseCity, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  let prompt: ReactNode = "Which country is it in?";
  if (phase === "city") prompt = <span className={s.bonus}>Right! Bonus: which city?</span>;
  else if (a?.right) prompt = <PointsLine points={a.points} parts={["100 country", `${a.speed} speed`, ...(a.cityRight ? ["100 city"] : [])]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <Miss>
        {a.country ? "Wrong" : "Time's up"} · {lm.country}
      </Miss>
    );

  let note: string | undefined;
  if (a) {
    const where = `${lm.city ? `${lm.city}, ` : ""}${lm.country}`;
    if (a.right && a.cityRight) note = `${where}. Spot on.`;
    else if (a.right && r.cities.length) note = `It's in ${lm.city}.`;
    else if (a.right) note = `${lm.country} it is.`;
    else if (a.country && a.country === lm.trap) note = `Not ${lm.trap}: it's in ${where}.`;
    else note = `It's in ${where}.`;
  }

  const streak = streakOf(answers, clean);
  // Once the country is right the card is stamped with it, and the cities take the countries' place.
  const stamped = country?.name === lm.country;
  const gone = index > 0 && phase === "country" ? rounds[index - 1]! : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(answers)}
        timer={phase === "country" ? { key: `c${index}`, ms: COUNTRY_MS } : phase === "city" ? { key: `y${index}`, ms: CITY_MS, tone: "accent" } : null}
      />
      <div className={k.duo}>
        <div
          className={`${k.stage} ${s.board}`}
          data-state={a ? (a.right ? "right" : "wrong") : "ask"}
          data-correct={a ? a.right : undefined}
          data-testid="landmarks-card"
          data-answer={lm.country}
          data-city={lm.city ?? ""}
        >
          <svg className={s.route} viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden>
            <path d="M-10 250C80 60 250 330 410 40" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="1 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* The cards still to come lie under this one. */}
          {[2, 1].map((i) => rounds[index + i] && <span key={index + i} className={s.under} data-depth={i} aria-hidden />)}
          <Postcard key={index} className={s.card} landmark={lm} index={index} label={note}>
            {stamped && (
              <div className={s.postmark} aria-hidden>
                <svg viewBox="0 0 150 80">
                  <path d="M6 26q9-8 18 0t18 0 18 0M2 40q9-8 18 0t18 0 18 0M6 54q9-8 18 0t18 0 18 0" />
                  <circle cx="106" cy="40" r="36" />
                  <circle cx="106" cy="40" r="28" />
                </svg>
                <b style={{ ["--len" as string]: Math.max(...lm.country.split(" ").map((w) => w.length)) }}>{lm.country}</b>
              </div>
            )}
          </Postcard>
          {gone && <Postcard key={index - 1} className={`${s.card} ${s.gone}`} landmark={gone.landmark} index={index - 1} />}
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          {stamped && r.cities.length ? (
            <div className={`${s.options} ${s.cities}`} key={`ct${index}`}>
              <span className={`${k.tile} ${s.country}`} data-tone="good">
                {lm.country}
              </span>
              {r.cities.map((c, i) => (
                <button key={c} type="button" className={`${k.option} ${s.opt}`} data-kind="city" data-long={c.split(" ").some((w) => w.length > 9) || undefined} data-state={!a ? "idle" : c === lm.city ? "answer" : c === a.city ? "picked" : "dim"} data-missed={(a && !a.cityRight) || undefined} onClick={() => chooseCity(c)} disabled={phase !== "city"} style={{ ["--i" as string]: i }}>
                  <span className={k.keycap}>{i + 1}</span>
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <div className={s.options} key={`o${index}`}>
              {r.countries.map((o, i) => (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={!a ? "idle" : o === lm.country ? "answer" : o === a.country ? "picked" : "dim"} data-missed={(a && !a.right) || undefined} onClick={() => chooseCountry(o)} disabled={phase !== "country"} style={{ ["--i" as string]: i }}>
                  <span className={k.keycap}>{i + 1}</span>
                  {o}
                </button>
              ))}
            </div>
          )}
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          {/* The trip so far: a stamp for every card, bright when you knew it. */}
          <div className={s.album} aria-hidden>
            {rounds.map((x, i) => {
              const done = answers[i];
              return (
                <span key={i} data-on={done ? true : undefined} data-right={done?.right || undefined} style={done?.right ? paint((["violet", "blue", "orchid", "indigo"] as const)[i % 4]!) : undefined}>
                  {done && (
                    <>
                      <Stamp>
                        <path d="M8 8h34v42H8Z" fill={done.right ? "var(--c)" : "var(--room-lo)"} />
                      </Stamp>
                      <Sight of={sightOf(x.landmark)[0]} />
                    </>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
