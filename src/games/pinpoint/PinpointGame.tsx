"use client";

import { geoGraticule10, geoPath } from "d3-geo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, formatKm, mapProjection, onTargetStreak, ROUND_MS, ROUNDS, scoreAnswer, WORLD } from "./logic";
import s from "./Pinpoint.module.css";

type Phase = "guess" | "reveal";
type Box = [number, number, number, number]; // x, y, w, h
const FULL: Box = [0, 0, WORLD.width, WORLD.height];
const ZOOM = 2.6;

export function PinpointGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const projection = useMemo(() => mapProjection(), []);
  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const graticule = useMemo(() => pathGen(geoGraticule10()) ?? "", [pathGen]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [pin, setPin] = useState<[number, number] | null>(null); // map x,y
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [target, setTarget] = useState<Box>(FULL);
  const view = useAnimatedBox(target);

  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("guess");
  const pinRef = useRef<[number, number] | null>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const coarse = useRef(false);

  const round = rounds[index]!;
  const cityXY = useMemo(() => projection([round.city.lon, round.city.lat])!, [projection, round]);

  useEffect(() => {
    coarse.current = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "guess") return;
    const p = pinRef.current;
    const lonLat = p ? (projection.invert!(p) as [number, number]) : null;
    const answer = scoreAnswer(round, lonLat, performance.now() - roundStart.current, onTargetStreak(answersRef.current));
    answersRef.current = [...answersRef.current, answer];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    // Frame both the pin and the answer.
    const pts = p ? [p, cityXY] : [cityXY];
    setTarget(frame(pts));
  }, [round, projection, cityXY]);

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "guess";
    pinRef.current = null;
    setPin(null);
    setPhase("guess");
    setTarget(FULL);
    const id = window.setTimeout(() => lockIn(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, lockIn]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: all.reduce((t, a) => t + a.points, 0),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (phaseRef.current === "guess") {
        if (pinRef.current) lockIn();
      } else next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lockIn, next]);

  const zoomed = target[2] < WORLD.width - 1;

  const onMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "guess" || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    const xy: [number, number] = [p.x, p.y];
    if (!projection.invert!(xy)) return; // outside the globe outline
    // On touch screens the first tap zooms in so the pin can be placed precisely.
    if (coarse.current && !zoomed) {
      setTarget(zoomAround(xy, ZOOM));
      return;
    }
    pinRef.current = xy;
    setPin(xy);
  };

  const score = answers.reduce((t, a) => t + a.points, 0);
  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  const streak = onTargetStreak(answers);
  const k = view[2] / WORLD.width; // map units per "screen unit" at full view
  const guessLine =
    last?.pin && phase === "reveal"
      ? pathGen({ type: "LineString", coordinates: [last.pin, [round.city.lon, round.city.lat]] }) ?? ""
      : "";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "guess" ? "Drop the pin" : verdict(last)}
        score={score}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.city} key={`c${index}`}>
        <span className={s.cityName}>{round.city.name}</span>
        <span className={s.country}>{round.city.country}</span>
      </div>

      <div className={s.mapWrap} data-phase={phase}>
        <svg
          ref={svgRef}
          className={s.map}
          viewBox={view.join(" ")}
          onClick={onMapClick}
          role="img"
          aria-label={`World map. Place a pin on ${round.city.name}.`}
        >
          <path d={graticule} className={s.graticule} vectorEffect="non-scaling-stroke" />
          <g className={s.land}>
            {WORLD.countries.map((c) => (
              <path key={c.name} d={c.d} vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          {phase === "reveal" && guessLine && <path d={guessLine} className={s.line} vectorEffect="non-scaling-stroke" />}

          {pin && (
            <g transform={`translate(${pin[0]} ${pin[1]}) scale(${k})`} className={s.pin} data-phase={phase}>
              <circle r={9} className={s.pinHalo} />
              <circle r={4.5} className={s.pinDot} />
            </g>
          )}

          {phase === "reveal" && (
            <g transform={`translate(${cityXY[0]} ${cityXY[1]}) scale(${k})`} className={s.target}>
              <circle r={16} className={s.pulse} />
              <circle r={6} className={s.targetDot} />
              <text y={-14} className={s.targetLabel}>
                {round.city.name}
              </text>
            </g>
          )}
        </svg>

        {phase === "guess" && zoomed && (
          <button type="button" className={s.zoomOut} onClick={() => setTarget(FULL)}>
            Zoom out
          </button>
        )}
        {phase === "guess" && !pin && <span className={s.mapHint}>{coarse.current && !zoomed ? "Tap to zoom in" : "Tap the map to place your pin"}</span>}
      </div>

      {phase === "guess" ? (
        <div className={s.actions}>
          <button type="button" className={s.lock} disabled={!pin} onClick={lockIn}>
            Lock in
          </button>
          {streak >= 2 && <span className={s.combo}>Combo × {Math.min(1.5, 1 + streak * 0.1).toFixed(1)}</span>}
        </div>
      ) : (
        <div className={s.result}>
          <div className={s.distance}>
            <span className="eyebrow">Distance</span>
            <span className={`${s.km} num`}>{last?.km == null ? "No pin" : formatKm(last.km)}</span>
          </div>
          <PointsLine
            points={last?.points ?? 0}
            parts={[`${last?.accuracyPoints ?? 0} accuracy`, `${last?.speedPoints ?? 0} speed`]}
            multiplier={last?.multiplier ?? 1}
            missText={last?.km == null ? "+0 · no pin" : "+0 · too far"}
          />
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}

function verdict(a: Answer | undefined) {
  if (!a || a.km === null) return "Out of time";
  if (a.km < 50) return "Bullseye";
  if (a.km < 300) return "Close";
  if (a.km < 1000) return "In the region";
  return "Far off";
}

function zoomAround([x, y]: [number, number], factor: number): Box {
  const w = WORLD.width / factor;
  const h = WORLD.height / factor;
  return clampBox([x - w / 2, y - h / 2, w, h]);
}

/** Smallest map-shaped box containing the points, with padding. */
function frame(points: [number, number][]): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const aspect = WORLD.width / WORLD.height;
  let w = Math.max(Math.max(...xs) - Math.min(...xs), 1) * 1.6;
  let h = Math.max(Math.max(...ys) - Math.min(...ys), 1) * 1.6;
  w = Math.max(w, h * aspect, WORLD.width / 5);
  h = w / aspect;
  if (w > WORLD.width) return FULL;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return clampBox([cx - w / 2, cy - h / 2, w, h]);
}

function clampBox([x, y, w, h]: Box): Box {
  return [Math.min(Math.max(0, x), WORLD.width - w), Math.min(Math.max(0, y), WORLD.height - h), w, h];
}

/** Eases the map's viewBox toward a target box. */
function useAnimatedBox(target: Box): Box {
  const [box, setBox] = useState<Box>(target);
  const from = useRef<Box>(target);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const step = (now: number) => {
      const t = reduce ? 1 : Math.min(1, Math.max(0, now - start) / 650);
      const e = 1 - (1 - t) ** 3;
      const b = origin.map((v, i) => v + (target[i]! - v) * e) as Box;
      from.current = b;
      setBox(b);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return box;
}
