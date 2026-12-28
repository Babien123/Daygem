"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EARTH_R, fitBox, polyline, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { type Box, fitPins, MapBoard, MapPins, Route } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { buzz, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { Compass } from "./Compass";
import { type Answer, compassWord, createRounds, rhumbPoints, type Round, ROUND_MS, ROUNDS, scoreAim } from "./logic";
import s from "./Heading.module.css";

type Phase = "aim" | "reveal";

/** Where you would have gone: from the first city along the heading you set, as far as the other one is. */
function wrongWay({ from, km }: Round, aim: number): [number, number][] {
  const rad = Math.PI / 180;
  const pts: [number, number][] = [];
  let [lon, lat] = [from.lon, from.lat];
  for (let i = 0; i <= 40 && Math.abs(lat) < 84; i++) {
    pts.push([((lon + 540) % 360) - 180, lat]);
    const step = km / EARTH_R / 40 / rad;
    lon += (step * Math.sin(aim * rad)) / Math.cos(lat * rad);
    lat += step * Math.cos(aim * rad);
  }
  return pts;
}

/** Keeps a view on the map. */
const inside = ([x, y, w, h]: Box): Box => {
  const keep = (v: number, size: number, all: number) => (size >= all ? (all - size) / 2 : Math.min(Math.max(0, v), all - size));
  return [keep(x, w, WORLD.width), keep(y, h, WORLD.height), w, h];
};

export function HeadingGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("aim");
  const [aim, setAim] = useState<number | null>(null);
  const [turn, setTurn] = useState(0); // the same heading, counted on past 360 so the needle never spins back
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const aimRef = useRef<number | null>(null);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dialRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const lastTick = useRef(0);
  const r = rounds[index]!;

  const lock = useCallback(() => {
    if (phase !== "aim") return;
    const a = scoreAim(r, aimRef.current, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.onTarget));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    setPhase("reveal");
  }, [phase, r]);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    aimRef.current = null;
    setAim(null);
    setTurn(0);
    setPhase("aim");
  }, [index]);

  useEffect(() => {
    if (phase !== "aim") return;
    const id = window.setTimeout(lock, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, lock]);

  const setTo = (b: number) => {
    const v = Math.round(((b % 360) + 360) % 360);
    if (Math.floor(v / 15) !== Math.floor(lastTick.current / 15)) {
      sfx.slide(v / 360);
      buzz(4);
    }
    lastTick.current = v;
    aimRef.current = v;
    setAim(v);
    setTurn((was) => was + ((((v - was) % 360) + 540) % 360) - 180);
  };

  const fromPointer = (e: React.PointerEvent) => {
    const box = dialRef.current!.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) < 6) return;
    setTo((Math.atan2(dx, -dy) * 180) / Math.PI);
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
      if (phase === "aim" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        setTo((aimRef.current ?? 0) + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 1 : 5));
      }
      if (phase === "aim" && e.key === "Enter" && aimRef.current !== null) lock();
      else if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, lock, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const from = toMap([r.from.lon, r.from.lat]);
  const to = toMap([r.to.lon, r.to.lat]);
  const line = useMemo(() => rhumbPoints(r.from, r.to), [r]);
  const south = to[1] > from[1] ? to : from;
  const off = useMemo(() => (a?.aim != null && !a.onTarget ? polyline(wrongWay(r, a.aim)) : ""), [a, r]);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !a ? (
            <>From <b>{r.from.name}</b>, which way is <b className={s.to}>{r.to.name}</b>?</>
          ) : a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.accuracyPoints} accuracy`, `${a.speedPoints} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a.aim === null ? "No heading set" : `${a.err}° off`} · it&apos;s {Math.round(r.bearing)}° {compassWord(r.bearing)}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "aim" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.table}>
        <MapBoard
          sea="green"
          land="gold"
          className={s.board}
          ms={700}
          view={(aspect, size) => (a ? fitPins(line.map(toMap), size) : inside(fitBox([from], aspect, 0, Math.min(330, 150 * aspect))))}
          over={
            <div className={m.place} data-at="bottom" data-side={a && south[0] < (from[0] + to[0]) / 2 ? "right" : undefined} key={`${index}${phase}`}>
              {a ? `${r.km.toLocaleString("en-US")} km · ${Math.round(r.bearing)}° ${compassWord(r.bearing)}` : `${r.to.name}, ${r.to.country}`}
            </div>
          }
        >
          {(u, box) => (
            <>
              {a && (
                <>
                  <Route d={polyline(line)} u={u} width={5} />
                  {off && <path d={off} className={`${m.miss} ${s.off}`} />}
                </>
              )}
              <MapPins
                u={u}
                box={box}
                pins={[
                  { id: `f${index}`, x: from[0], y: from[1], tone: "ruby", size: 1.1, ring: !a, label: r.from.name },
                  ...(a ? [{ id: `t${index}`, x: to[0], y: to[1], tone: "blue" as const, size: 1.1, delay: 620, label: r.to.name }] : []),
                ]}
              />
            </>
          )}
        </MapBoard>

        <div className={s.side}>
          <div className={`${k.fit} ${s.fit}`}>
            <div>
              <Compass
                turn={aim === null ? null : turn}
                truth={a ? r.bearing : null}
                good={!!a?.onTarget}
                svgRef={dialRef}
                data-testid="heading-dial"
                role="slider"
                aria-label="Compass heading"
                aria-valuemin={0}
                aria-valuemax={359}
                aria-valuenow={aim ?? 0}
                tabIndex={0}
                onPointerDown={(e) => {
                  if (phase !== "aim") return;
                  dragging.current = true;
                  (e.currentTarget as Element).setPointerCapture(e.pointerId);
                  fromPointer(e);
                }}
                onPointerMove={(e) => dragging.current && phase === "aim" && fromPointer(e)}
                onPointerUp={() => (dragging.current = false)}
                onPointerCancel={() => (dragging.current = false)}
              />
              {aim === null && !a && <span className={s.drag}>Drag to aim</span>}
            </div>
          </div>
          {aim !== null && (
            <span className={s.readout} data-tone={a ? (a.onTarget ? "good" : "bad") : undefined} key={phase}>
              {a ? <><b>{a.err}°</b> off</> : <><b>{aim}°</b> {compassWord(aim)}</>}
            </span>
          )}
        </div>
      </div>

      <div className={`${m.foot} ${s.foot}`}>
        {phase === "aim" ? (
          <button type="button" className={k.next} onClick={lock} disabled={aim === null}>
            Lock in
          </button>
        ) : (
          <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
          </button>
        )}
        <span className={`${k.hint} ${k.keys}`}>{phase === "aim" ? "Arrow keys turn it by 5°, with Shift by 1°." : "The line is a steady compass heading."}</span>
      </div>
    </div>
  );
}
