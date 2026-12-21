"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { WorldMap } from "@/games/kit/WorldMap";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, latLabel, ROUND_MS, ROUNDS, scoreGuess } from "./logic";
import s from "./DueNorth.module.css";

type Phase = "order" | "reveal";
const VIEW: [number, number, number, number] = [0, 18, WORLD.width, WORLD.height - 30];
const TONES = ["#8b7cf6", "#6fa8dc", "#d9a35b", "#e08fb0"];

export function DueNorthGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("order");
  const [guess, setGuess] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const guessRef = useRef<number[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const lock = useCallback(
    (g: number[]) => {
      if (phase !== "order") return;
      // Out of time: whatever's left goes on in the order shown.
      const full = g.length ? [...g, ...[0, 1, 2, 3].filter((k) => !g.includes(k))] : null;
      const a = scoreGuess(r, full, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.perfect));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      if (full) setGuess(full);
      setPhase("reveal");
    },
    [phase, r],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    guessRef.current = [];
    setGuess([]);
    setPhase("order");
  }, [index]);

  useEffect(() => {
    if (phase !== "order") return;
    const id = window.setTimeout(() => lock(guessRef.current), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, lock]);

  const tap = (k: number) => {
    if (phase !== "order") return;
    const g = guessRef.current;
    if (g.length >= 4) return;
    const at = g.indexOf(k);
    const nextG = at >= 0 ? g.slice(0, at) : [...g, k];
    guessRef.current = nextG;
    setGuess(nextG);
    if (at >= 0) sfx.back();
    else sfx.select(nextG.length);
    if (nextG.length === 3) {
      // The last one can only go at the bottom.
      const last = [0, 1, 2, 3].find((x) => !nextG.includes(x))!;
      guessRef.current = [...nextG, last];
      setGuess(guessRef.current);
      window.setTimeout(() => lock(guessRef.current), 380);
    }
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "order" && k >= 1 && k <= 4) tap(k - 1);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const a = phase === "reveal" ? answers[index] : undefined;
  const unit = VIEW[2] / 100;
  const trueRank = (k: number) => r.order.indexOf(k);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "order" ? (
            <>Tap them from <b>north</b> to <b>south</b></>
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.pairs}/6 pairs`, ...(a.perfect ? ["100 perfect", `${a.speed} speed`] : [])]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}><MissSound />{a?.guess.length ? "Upside down!" : "Time's up"}</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "order" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.stage} data-phase={phase}>
        <WorldMap viewBox={VIEW}>
          {phase === "reveal" &&
            r.cities.map((c, k) => {
              const [x, y] = toMap([c.lon, c.lat]);
              return (
                <g key={`${index}-${k}`} className={s.parallel} style={{ animationDelay: `${trueRank(k) * 140}ms`, color: TONES[k] }}>
                  <line x1={VIEW[0]} x2={VIEW[0] + VIEW[2]} y1={y} y2={y} style={{ strokeWidth: unit * 0.25 }} />
                  <circle cx={x} cy={y} r={unit * 1.1} />
                  <text x={x} y={trueRank(k) % 2 ? y + unit * 3.6 : y - unit * 1.9} style={{ fontSize: unit * 3, strokeWidth: unit * 3 * 0.22 }} textAnchor="middle">
                    {c.name}
                  </text>
                </g>
              );
            })}
        </WorldMap>
        <div className={s.compass} aria-hidden>
          <span>N</span>
          <i />
          <span>S</span>
        </div>
      </div>

      <div className={s.cards} key={`c${index}`}>
        {r.cities.map((c, k) => {
          const mine = guess.indexOf(k);
          const truth = trueRank(k);
          const state = phase === "order" ? (mine >= 0 ? "placed" : "idle") : mine === truth ? "right" : "wrong";
          return (
            <button key={c.name} type="button" className={s.card} data-state={state} onClick={() => tap(k)} disabled={phase !== "order"} style={{ animationDelay: `${k * 60}ms`, ["--tone" as string]: TONES[k] }}>
              <span className={s.rank} data-on={mine >= 0 || undefined}>{mine >= 0 ? mine + 1 : ""}</span>
              <span className={s.city}>{c.name}</span>
              <span className={s.country}>{c.country}</span>
              {phase === "reveal" && (
                <span className={`${s.lat} num`}>
                  {latLabel(c.lat)} · #{truth + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "order" ? "Tap a numbered city to undo. The last one fills itself in." : "Lines are true latitudes: on this map they run straight across."}</span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
