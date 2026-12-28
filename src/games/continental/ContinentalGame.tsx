"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HUES, type HueId, paint } from "@/components/play/palette";
import { ATLAS, type Continent, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { type Box, growTo, MapBoard } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createDeck, GAME_MS, PENALTY_MS, scorePick } from "./logic";
import s from "./Continental.module.css";

/** Laid out roughly like the map: west to east, north row then south row. Each continent has a colour, on its button and on the map. */
const PADS: { id: Continent; short: string; hue: HueId; view: string }[] = [
  { id: "North America", short: "N. America", hue: "ice", view: "95 40 270 215" },
  { id: "Europe", short: "Europe", hue: "orchid", view: "455 62 175 135" },
  { id: "Asia", short: "Asia", hue: "ruby", view: "560 55 330 265" },
  { id: "South America", short: "S. America", hue: "green", view: "255 262 155 215" },
  { id: "Africa", short: "Africa", hue: "orange", view: "435 175 215 225" },
  { id: "Oceania", short: "Oceania", hue: "gold", view: "775 292 215 165" },
];
export const CONTINENT_COLOR = Object.fromEntries(PADS.map((p) => [p.id, HUES[p.hue].a])) as Record<Continent, string>;

/** The outline of a whole continent, for its button. */
const CONTINENT = Object.fromEntries(
  PADS.map((p) => {
    const names = new Set(ATLAS.filter((c) => c.cont === p.id).map((c) => c.name));
    return [p.id, WORLD.countries.filter((c) => names.has(c.name)).map((c) => c.d).join("")];
  }),
) as Record<Continent, string>;
const VIEW: Box = [40, 18, WORLD.width - 60, WORLD.height - 50];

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
        setPainted((p) => ({ ...p, [c.name]: "#d5284a" }));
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
    <div className={m.game}>
      <GameHud
        round={right}
        label="Sorted"
        prompt={
          last && !last.correct && miss ? (
            <Miss silent>
              {miss.name} is in {miss.cont}
            </Miss>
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

      <div className={k.duo}>
        <MapBoard
          sea="violet"
          land="indigo"
          className={s.board}
          view={(aspect) => growTo(VIEW, aspect)}
          fills={painted}
          over={
            <>
              <div className={s.card} key={pos} data-frozen={frozen || undefined} data-testid="continental-country">
                <span>{c.label}</span>
              </div>
              {last && (
                <span className={s.gain} key={`g${answers.length}`} data-ok={last.correct || undefined}>
                  {last.correct ? `+${last.points}` : "combo lost"}
                </span>
              )}
            </>
          }
        />

        <div>
          <div className={s.pads}>
            {PADS.map((p, n) => (
              <button
                key={p.id}
                type="button"
                className={`${k.tile} ${s.pad}`}
                style={paint(p.hue)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  pick(p.id);
                }}
                onClick={(e) => e.detail === 0 && pick(p.id)}
                disabled={frozen}
                data-flash={flash && flash.id === p.id ? `${flash.ok ? "ok" : "bad"}${flash.n % 2}` : undefined}
                data-on={frozen && miss?.cont === p.id ? "" : undefined}
                data-dim={frozen && miss?.cont !== p.id ? "" : undefined}
              >
                <svg viewBox={p.view} className={s.shape} aria-hidden>
                  <path d={CONTINENT[p.id]} />
                </svg>
                <span className={`${k.keycap} ${m.cap}`}>{n + 1}</span>
                <span className={s.padName}>{p.short}</span>
              </button>
            ))}
          </div>
          <div className={m.foot}>
            <p className={k.hint}>Central America and the Caribbean count as North America.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
