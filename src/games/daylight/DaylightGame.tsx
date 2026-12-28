"use client";

import { geoCircle, geoPath } from "d3-geo";
import { type CSSProperties, memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toMap, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { LandBase, mapGrid, MapPin, mapPaint } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss } from "@/games/kit/PointsLine";
import { Scene } from "@/games/kit/Scene";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Moon, Sun } from "@/games/kit/SunMoon";
import { useSize } from "@/games/kit/useSize";
import { mapProjection } from "@/games/pinpoint/logic";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Card, CITIES, createMoments, formatUtc, GAME_MS, MOMENT_MS, PENALTY_MS, scoreCall, simUtc, subsolarPoint } from "./logic";
import s from "./Daylight.module.css";

const pathGen = geoPath(mapProjection());
const SPHERE = pathGen({ type: "Sphere" }) ?? "";
const GRID = mapGrid();
const [[X0, Y0], [X1, Y1]] = pathGen.bounds({ type: "Sphere" });
const [W, H] = [X1 - X0, Y1 - Y0];
const VIEW = `${X0} ${Y0} ${W} ${H}`;
/** Map units to percent of the globe. */
const pctX = (x: number) => ((x - X0) / W) * 100;
const pctY = (y: number) => ((y - Y0) / H) * 100;

/** Antarctica's coast, roughly: the map data stops short of it, and a whole globe looks bare without. */
const ICE = [
  [-180, -78], [-160, -78], [-148, -76.5], [-132, -74.5], [-118, -74], [-102, -73], [-92, -72.5], [-78, -73], [-70, -70], [-66, -66.5], [-58, -63.5], [-61, -67], [-61, -72], [-59, -75], [-46, -78], [-34, -78], [-22, -74.5], [-10, -71.2],
  [8, -70], [28, -69.4], [40, -68.4], [52, -66.8], [66, -67.8], [73, -69.6], [84, -67], [96, -66], [112, -66.2], [130, -66.2], [144, -67.2], [158, -69.5], [170, -72.4], [167, -77.4], [180, -78], [180, -82], [180, -86], [180, -90], [-180, -90], [-180, -86], [-180, -82],
].map(([lon, lat], n) => `${n ? "L" : "M"}${toMap([lon!, lat!]).map((v) => v.toFixed(1)).join(" ")}`).join("") + "Z";

/** The lights of the world: every city in the game, and a few smaller towns round it, each a dot on one path. */
const LIGHTS = CITIES.flatMap((c, n) => {
  const [x, y] = toMap([c.lon, c.lat]);
  const towns = c.tier === 1 ? 3 : 2;
  return [[x, y] as const, ...Array.from({ length: towns }, (_, i) => [x + Math.cos(n * 2.4 + i * 2.1) * (5 + ((n + i) % 3) * 3), y + Math.sin(n * 2.4 + i * 2.1) * (4 + ((n + i) % 3) * 2)] as const)];
}).map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");

/** The whole world in daylight, on a thick golden plate. Drawn once. */
const DayWorld = memo(function DayWorld({ u }: { u: number }) {
  const id = useId();
  return (
    <svg viewBox={VIEW} className={s.layer} role="img" aria-label="World map with the night side shaded">
      <defs>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffcb40" />
          <stop offset="1" stopColor="#f09a16" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#4cc4f8" />
          <stop offset="1" stopColor="#1c78de" />
        </radialGradient>
      </defs>
      <path d={SPHERE} className={s.cast} transform={`translate(0 ${20 * u})`} />
      <path d={SPHERE} className={s.side} transform={`translate(0 ${9 * u})`} />
      <path d={SPHERE} fill={`url(#${id}s)`} stroke={`url(#${id}r)`} className={s.rim} />
      <path d={GRID} className={m.grid} />
      <LandBase u={u} />
      <path d={ICE} className={s.ice} />
      <g className={m.land}>
        {WORLD.countries.map((c) => (
          <path key={c.name} d={c.d} />
        ))}
      </g>
    </svg>
  );
});

/** The same world by night, with its lights on. Drawn once too; only the shape it is cut to moves. */
const NightWorld = memo(function NightWorld() {
  const id = useId();
  return (
    <svg viewBox={VIEW} className={s.layer} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a30c4" />
          <stop offset="1" stopColor="#2c239e" />
        </linearGradient>
      </defs>
      <path d={SPHERE} fill={`url(#${id})`} />
      <g className={s.nightLand}>
        {WORLD.countries.map((c) => (
          <path key={c.name} d={c.d} />
        ))}
      </g>
      <path d={ICE} className={s.nightIce} />
      <path d={LIGHTS} className={s.glow} />
      <path d={LIGHTS} className={s.light} />
    </svg>
  );
});

/** Where the night lies at this minute, with the dusk along its edge, the sun where it stands overhead and the moon opposite. */
function Night({ utc, u }: { utc: number; u: number }) {
  const id = useId();
  const [lon, lat] = subsolarPoint(utc);
  const night = geoCircle().center([lon + 180, -lat]).radius(89.9).precision(2)();
  const sun = toMap([lon, lat]);
  const moon = toMap([((lon + 360) % 360) - 180, -lat]);
  const at = ([x, y]: [number, number]) => ({ left: `${pctX(x)}%`, top: `${pctY(y)}%` });
  return (
    <>
      <svg width="0" height="0" className={s.shape} aria-hidden>
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d={pathGen(night) ?? ""} transform={`scale(${1 / W} ${1 / H}) translate(${-X0} ${-Y0})`} />
        </clipPath>
      </svg>
      <div className={s.night} style={{ clipPath: `url(#${id})` }}>
        <NightWorld />
      </div>
      <svg viewBox={VIEW} className={s.layer} aria-hidden>
        {[16, 9, 3].map((w) => (
          <path key={w} d={pathGen({ type: "LineString", coordinates: night.coordinates[0]! }) ?? ""} strokeWidth={w * u} className={s.dusk} data-w={w} />
        ))}
      </svg>
      <span className={s.sun} style={at(sun)}><Sun /></span>
      <span className={s.moon} style={at(moon)}><Moon stars={false} /></span>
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
      if (now - last > 160) {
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
  const [globe, size] = useSize();
  const u = W / (size.w || 340);

  return (
    <div className={m.game} data-testid="daylight" data-frozen={frozen || undefined}>
      <GameHud
        round={right}
        label="Right"
        prompt={
          frozen && flash ? (
            <Miss silent>
              {flash.card.city.name}: {flash.card.day ? "the sun is up" : "it's night"}
            </Miss>
          ) : streak >= 2 ? (
            <span className={s.combo} key={streak}>
              {streak} in a row · <b>×{comboMultiplier(streak).toFixed(1)}</b>
            </span>
          ) : (
            "Is the sun up there?"
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={`${k.wings} ${s.wings}`}>
        <div className={`${k.stage} ${s.sky}`} data-frozen={frozen || undefined}>
          <div className={s.stars} />
          <Scene kind="city" className={s.town} />
          <span className={s.clock} key={`c${momentIdx}`} data-testid="daylight-clock">
            <span>{clock.date}</span>
            <b>{clock.time}</b>
            <span>UTC</span>
          </span>
          <div className={s.globe} ref={globe} style={GLOBE}>
            <DayWorld u={u} />
            <Night utc={utc} u={u} />
            {pin && flash && (
              <svg viewBox={VIEW} className={s.layer} key={flash.n} data-out={flash.ok || undefined} aria-hidden>
                <MapPin x={pin[0]} y={pin[1]} u={u} tone={flash.ok ? "good" : "bad"} ring label={flash.ok ? undefined : flash.card.city.name} box={[X0, Y0, W, H]} />
              </svg>
            )}
            <Bursts bursts={bursts} />
          </div>
          <div className={s.card} key={`${momentIdx}-${cardPos}`} data-testid="daylight-card" data-answer={card.day ? "day" : "night"} data-city={card.city.name}>
            <b className={s.name}>{card.city.name}</b>
            <span className={s.country}>{card.city.country}</span>
          </div>
        </div>

        {[true, false].map((day) => (
          <button
            key={String(day)}
            type="button"
            className={`${k.option} ${s.opt}`}
            data-kind={day ? "day" : "night"}
            data-testid={day ? "daylight-day" : "daylight-night"}
            data-state={frozen && flash ? (day === flash.card.day ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(day);
            }}
            onClick={(e) => e.detail === 0 && call(day)}
          >
            <span className={k.keycap}>{day ? "←" : "→"}</span>
            {day ? <Sun className={s.icon} /> : <Moon className={s.icon} />}
            {day ? "Day" : "Night"}
          </button>
        ))}
      </div>
    </div>
  );
}

const GLOBE: CSSProperties = { ...mapPaint("blue", "green"), aspectRatio: `${W} / ${H}` };
