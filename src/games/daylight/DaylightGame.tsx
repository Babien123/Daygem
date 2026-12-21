"use client";

import { geoCircle, geoPath } from "d3-geo";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toMap, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import wm from "@/games/kit/WorldMap.module.css";
import { mapProjection } from "@/games/pinpoint/logic";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Card, createMoments, formatUtc, GAME_MS, MOMENT_MS, PENALTY_MS, scoreCall, simUtc, subsolarPoint } from "./logic";
import s from "./Daylight.module.css";

/** The map's own box, trimmed to the top of the globe (the bottom stops short of Antarctica). */
const VIEW: [number, number, number, number] = [0, 34, WORLD.width, WORLD.height - 34];
/** Map units → percent of the stage box. */
const pctX = (x: number) => ((x - VIEW[0]) / VIEW[2]) * 100;
const pctY = (y: number) => ((y - VIEW[1]) / VIEW[3]) * 100;
const pathGen = geoPath(mapProjection());
const SPHERE = pathGen({ type: "Sphere" }) ?? "";
/** Night, then the three twilights: each band a little darker toward the middle of the night. */
const BANDS = [90, 84, 78, 72];

const Land = memo(function Land() {
  return (
    <g className={`${wm.land} ${s.land}`}>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} />
      ))}
    </g>
  );
});

function NightLayer({ utc }: { utc: number }) {
  const [lon, lat] = subsolarPoint(utc);
  const anti: [number, number] = [lon + 180, -lat];
  const sun = toMap([lon, lat]);
  return (
    <>
      <circle cx={sun[0]} cy={sun[1]} r={110} fill="url(#daylight-glow)" className={s.sunGlow} />
      <g className={s.night}>
        {BANDS.map((r) => (
          <path key={r} d={pathGen(geoCircle().center(anti).radius(r === 90 ? 89.9 : r).precision(2)()) ?? ""} />
        ))}
      </g>
      <g transform={`translate(${sun[0].toFixed(1)} ${sun[1].toFixed(1)})`} className={s.sun}>
        <circle r={7} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={0} y1={-10} x2={0} y2={-14} transform={`rotate(${i * 45})`} />
        ))}
      </g>
    </>
  );
}

type Flash = { card: Card; ok: boolean; n: number };

export function DaylightGame({ seed, onFinish }: GameViewProps) {
  const moments = useMemo(() => createMoments(seed), [seed]);
  const [momentIdx, setMomentIdx] = useState(0);
  const [cardPos, setCardPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [realMs, setRealMs] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const momentStart = useRef(0);
  const shownAt = useRef(0);
  const done = useRef(false);
  const frozenRef = useRef(false);
  const [bursts, burst] = useBursts();
  const moment = moments[momentIdx % moments.length]!;
  const card = moment.cards[cardPos % moment.cards.length]!;
  const utc = simUtc(moment, realMs);

  // Game clock and the moving shadow.
  useEffect(() => {
    const t0 = performance.now();
    momentStart.current = t0;
    shownAt.current = t0;
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      if (now - last > 50) {
        last = now;
        setRealMs(Math.max(0, now - momentStart.current));
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const id = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: GAME_MS });
    }, GAME_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(id);
    };
  }, [onFinish]);

  const advance = useCallback(() => {
    const now = performance.now();
    shownAt.current = now;
    if (now - momentStart.current >= MOMENT_MS || cardPos + 1 >= moment.cards.length) {
      momentStart.current = now;
      setRealMs(0);
      setMomentIdx((m) => m + 1);
      setCardPos(0);
    } else setCardPos((p) => p + 1);
  }, [cardPos, moment]);

  const call = useCallback(
    (day: boolean) => {
      if (done.current || frozenRef.current) return;
      const a = scoreCall(card, day, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setFlash({ card, ok: a.correct, n: answersRef.current.length });
      if (a.correct) {
        sfx.correct(comboLevel(a.multiplier));
        const [x, y] = toMap([card.city.lon, card.city.lat]);
        if (a.multiplier >= 1.3) burst({ x: pctX(x), y: pctY(y), tone: "great", sparks: 10, spread: 40 });
        advance();
      } else {
        sfx.wrong();
        frozenRef.current = true;
        setFrozen(true);
        window.setTimeout(() => {
          frozenRef.current = false;
          setFrozen(false);
          advance();
        }, PENALTY_MS);
      }
    },
    [card, advance, burst],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "1" || e.key.toLowerCase() === "d") call(true);
      if (e.key === "ArrowRight" || e.key === "2" || e.key.toLowerCase() === "n") call(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  const streak = streakOf(answers, (x) => x.correct);
  const right = answers.filter((a) => a.correct).length;
  const clock = formatUtc(utc);
  const pin = flash ? toMap([flash.card.city.lon, flash.card.city.lat]) : null;

  return (
    <div className={s.game} data-testid="daylight" data-frozen={frozen || undefined}>
      <GameHud
        round={right}
        label="Right"
        prompt={
          frozen && flash ? (
            <span className={s.bad}>
              {flash.card.city.name}: {flash.card.day ? "the sun is up" : "it's night"}
            </span>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · × {comboMultiplier(streak).toFixed(1)}
            </span>
          ) : (
            "Is the sun up there?"
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={s.stage} data-frozen={frozen || undefined}>
        <svg viewBox={VIEW.join(" ")} className={s.map} role="img" aria-label="World map with the night side shaded">
          <defs>
            <radialGradient id="daylight-glow">
              <stop offset="0" stopColor="#f6cf6b" stopOpacity="0.22" />
              <stop offset="1" stopColor="#f6cf6b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d={SPHERE} className={s.edge} />
          <Land />
          <NightLayer utc={utc} />
          {pin && flash && (
            <g key={flash.n} transform={`translate(${pin[0].toFixed(1)} ${pin[1].toFixed(1)})`} className={s.pin} data-ok={flash.ok || undefined} data-hold={frozen || undefined}>
              <circle r={14} className={s.pinRing} />
              <circle r={4} className={s.pinDot} />
            </g>
          )}
        </svg>
        <span className={s.clock} key={`c${momentIdx}`} data-testid="daylight-clock">
          <span className={s.date}>{clock.date}</span>
          <b className={s.time}>{clock.time}</b>
          <span className={s.utc}>UTC</span>
        </span>
        {frozen && flash && pin && (
          <span className={s.pinLabel} style={{ left: `${Math.min(86, Math.max(14, pctX(pin[0])))}%`, top: `${pctY(pin[1])}%` }} data-below={pctY(pin[1]) < 25 || undefined}>
            {flash.card.city.name}
          </span>
        )}
        <Bursts bursts={bursts} />
      </div>

      <div className={s.card} key={`${momentIdx}-${cardPos}`} data-testid="daylight-card" data-answer={card.day ? "day" : "night"} data-city={card.city.name}>
        <b className={s.name}>{card.city.name}</b>
        <span className={s.country}>{card.city.country}</span>
      </div>

      <div className={s.options}>
        {[true, false].map((day) => (
          <button
            key={String(day)}
            type="button"
            className={s.opt}
            data-kind={day ? "day" : "night"}
            data-testid={day ? "daylight-day" : "daylight-night"}
            data-state={frozen && flash ? (day === flash.card.day ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(day);
            }}
            onClick={(e) => e.detail === 0 && call(day)}
          >
            <span className={s.key}>{day ? "←" : "→"}</span>
            <Icon day={day} />
            {day ? "Day" : "Night"}
          </button>
        ))}
      </div>
    </div>
  );
}

function Icon({ day }: { day: boolean }) {
  return day ? (
    <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1="12" y1="2.5" x2="12" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 45} 12 12)`} />
      ))}
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
    </svg>
  );
}
