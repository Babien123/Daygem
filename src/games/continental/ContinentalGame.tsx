"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Continent, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDeck, GAME_MS, PENALTY_MS, scorePick } from "./logic";
import s from "./Continental.module.css";

/** Laid out roughly like the map: west to east, north row then south row. */
const PADS: { id: Continent; short: string; color: string }[] = [
  { id: "North America", short: "N. America", color: "#6fa8dc" },
  { id: "Europe", short: "Europe", color: "#a597ff" },
  { id: "Asia", short: "Asia", color: "#e5675f" },
  { id: "South America", short: "S. America", color: "#4fbf8b" },
  { id: "Africa", short: "Africa", color: "#e0a54a" },
  { id: "Oceania", short: "Oceania", color: "#6cc2c9" },
];
export const CONTINENT_COLOR = Object.fromEntries(PADS.map((p) => [p.id, p.color])) as Record<Continent, string>;

const Map = memo(function Map({ painted }: { painted: Record<string, string> }) {
  return (
    <svg viewBox={`0 18 ${WORLD.width} ${WORLD.height - 30}`} className={s.map} aria-hidden>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} style={painted[c.name] ? { fill: painted[c.name] } : undefined} data-painted={painted[c.name] ? "1" : undefined} />
      ))}
    </svg>
  );
});

export function ContinentalGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [painted, setPainted] = useState<Record<string, string>>({});
  const [frozenUntil, setFrozenUntil] = useState(0);
  const [miss, setMiss] = useState<{ name: string; cont: Continent; picked: Continent } | null>(null);
  const [flash, setFlash] = useState<{ id: Continent; ok: boolean; n: number } | null>(null);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const startAt = useRef(0);
  const done = useRef(false);
  const c = deck[pos % deck.length]!;

  useEffect(() => {
    startAt.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      const all = answersRef.current;
      onFinish({ perfect: all.every((a) => a.correct) && all.length >= 10, score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: GAME_MS });
    }, GAME_MS);
    return () => window.clearTimeout(id);
  }, [onFinish]);

  const pick = useCallback(
    (cont: Continent) => {
      const now = performance.now();
      if (done.current || now < frozenUntil) return;
      const a = scorePick(c, cont, now - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setFlash({ id: cont, ok: a.correct, n: answersRef.current.length });
      if (a.correct) {
        sfx.correct(comboLevel(a.multiplier));
        setPainted((p) => ({ ...p, [c.name]: CONTINENT_COLOR[cont] }));
        setMiss(null);
      } else {
        sfx.wrong();
        setPainted((p) => ({ ...p, [c.name]: "#5a2a2a" }));
        setMiss({ name: c.label, cont: c.cont as Continent, picked: cont });
        setFrozenUntil(now + PENALTY_MS);
        window.setTimeout(() => setFrozenUntil(0), PENALTY_MS);
      }
      shownAt.current = now + (a.correct ? 0 : PENALTY_MS);
      setPos((p) => p + 1);
    },
    [c, frozenUntil],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (k >= 1 && k <= 6) pick(PADS[k - 1]!.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick]);

  const right = answers.filter((a) => a.correct).length;
  const streak = streakOf(answers, (x) => x.correct);
  const frozen = frozenUntil > 0;
  const last = answers[answers.length - 1];

  return (
    <div className={s.game}>
      <GameHud
        round={right}
        label="Sorted"
        prompt={
          last && !last.correct && miss ? (
            <span className={s.bad}>
              {miss.name} is in {miss.cont}
            </span>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · × {comboMultiplier(streak).toFixed(1)}
            </span>
          ) : (
            "Which continent?"
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={s.stage}>
        <Map painted={painted} />
        <div className={s.card} key={pos} data-frozen={frozen || undefined} data-testid="continental-country">
          <span className={s.name}>{c.label}</span>
        </div>
        {last && (
          <span className={s.gain} key={`g${answers.length}`} data-ok={last.correct || undefined}>
            {last.correct ? `+${last.points}` : "combo lost"}
          </span>
        )}
      </div>

      <div className={s.pads} data-frozen={frozen || undefined}>
        {PADS.map((p, k) => (
          <button
            key={p.id}
            type="button"
            className={s.pad}
            style={{ ["--c" as string]: p.color }}
            onPointerDown={(e) => {
              e.preventDefault();
              pick(p.id);
            }}
            onClick={(e) => e.detail === 0 && pick(p.id)}
            disabled={frozen}
            data-flash={flash && flash.id === p.id ? `${flash.ok ? "ok" : "bad"}${flash.n % 2}` : undefined}
            data-answer={frozen && miss?.cont === p.id ? "1" : undefined}
          >
            <span className={s.key}>{k + 1}</span>
            <span className={s.padName}>{p.short}</span>
          </button>
        ))}
      </div>
      <p className={s.hint}>Central America and the Caribbean count as North America.</p>
    </div>
  );
}
