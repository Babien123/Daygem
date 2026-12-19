"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { KIND_LABEL } from "./data";
import { LandmarkIcon } from "./Icon";
import { type Answer, CITY_MS, COUNTRY_MS, createRounds, ROUNDS, scoreRound } from "./logic";
import s from "./Landmarks.module.css";

type Phase = "country" | "city" | "reveal";

export function LandmarksGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("country");
  const [country, setCountry] = useState<{ name: string | null; ms: number } | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const lm = r.landmark;

  const finishRound = useCallback(
    (c: { name: string | null; ms: number }, city: string | null) => {
      const a = scoreRound(r, c.name, c.ms, city, streakOf(answersRef.current, (x) => x.right && (x.cityRight || x.city === null)));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [r],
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
      scrollGameIntoView(rootRef.current);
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
      const k = Number(e.key);
      if (phase === "country" && k >= 1 && k <= 4) chooseCountry(r.countries[k - 1]!);
      else if (phase === "city" && k >= 1 && k <= 3) chooseCity(r.cities[k - 1]!);
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chooseCountry, chooseCity, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  let prompt: ReactNode = "Which country is it in?";
  if (phase === "city") prompt = <span className={s.good}>Right! Bonus: which city?</span>;
  else if (a?.right) prompt = <PointsLine points={a.points} parts={["100 country", `${a.speed} speed`, ...(a.cityRight ? ["100 city"] : [])]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.country ? "Wrong" : "Time's up"} · {lm.country}
      </span>
    );

  let note = "";
  if (a) {
    if (a.right && a.cityRight) note = `${lm.city}, ${lm.country}. Spot on.`;
    else if (a.right && r.cities.length) note = `It's in ${lm.city}.`;
    else if (a.right) note = `${lm.country} it is.`;
    else if (a.country && a.country === lm.trap) note = `Not ${lm.trap}: it's in ${lm.city ? `${lm.city}, ` : ""}${lm.country}.`;
    else note = `It's in ${lm.city ? `${lm.city}, ` : ""}${lm.country}.`;
  }

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={prompt}
        score={sumPoints(answers)}
        timer={phase === "country" ? { key: `c${index}`, ms: COUNTRY_MS } : phase === "city" ? { key: `y${index}`, ms: CITY_MS, tone: "accent" } : null}
      />
      <div className={s.postcard} key={`p${index}`} data-correct={a ? a.right : undefined} data-testid="landmarks-card" data-answer={lm.country} data-city={lm.city ?? ""}>
        <div className={s.picture} data-kind={lm.kind}>
          <span className={s.sun} aria-hidden />
          <LandmarkIcon kind={lm.kind} className={s.icon} />
          <span className={s.ground} aria-hidden />
        </div>
        <div className={s.back}>
          <span className={s.stamp} aria-hidden>
            <LandmarkIcon kind={lm.kind} className={s.stampIcon} />
          </span>
          <span className={s.kind}>{KIND_LABEL[lm.kind]}</span>
          <span className={s.name}>{lm.name}</span>
          <span className={s.tier} role="img" aria-label={`Difficulty ${lm.tier} of 3`}>
            {[1, 2, 3].map((t) => (
              <span key={t} data-on={t <= lm.tier} />
            ))}
          </span>
          {a && <span className={s.note}>{note}</span>}
          {a?.right && <span className={s.postmark} aria-hidden>{lm.country}</span>}
        </div>
      </div>
      {phase === "city" ? (
        <div className={s.cities} key={`ct${index}`}>
          {r.cities.map((c, k) => (
            <button key={c} type="button" className={s.opt} data-kind="city" onClick={() => chooseCity(c)} style={{ animationDelay: `${k * 50}ms` }}>
              <span className={s.key}>{k + 1}</span>
              {c}
            </button>
          ))}
        </div>
      ) : (
        <div className={s.options} key={`o${index}`}>
          {r.countries.map((o, k) => {
            const state = phase === "country" ? "idle" : o === lm.country ? "answer" : o === a?.country ? "picked" : "dim";
            return (
              <button key={o} type="button" className={s.opt} data-state={state} onClick={() => chooseCountry(o)} disabled={phase !== "country"} style={{ animationDelay: `${120 + k * 50}ms` }}>
                <span className={s.key}>{k + 1}</span>
                {o}
                {state === "answer" && a?.right && <KnowledgeBurst color="#4fbf8b" />}
              </button>
            );
          })}
        </div>
      )}
      {phase === "reveal" && r.cities.length > 0 && a?.right && (
        <div className={s.cityLine} data-ok={a.cityRight || undefined}>
          {r.cities.map((c) => (
            <span key={c} data-state={c === lm.city ? "answer" : c === a.city ? "picked" : "dim"}>
              {c}
            </span>
          ))}
        </div>
      )}
      <p className={s.hint}>Neighbours and look-alikes are the traps. Keys 1–4 work too.</p>
    </div>
  );
}
