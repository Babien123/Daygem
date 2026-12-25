"use client";

import { geoGraticule10, geoPath } from "d3-geo";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import { formatKm, mapProjection, WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, antipodeOf, createRounds, onTargetStreak, ROUND_MS, ROUNDS, scoreAnswer, whereText } from "./logic";
import s from "./Antipode.module.css";

type Phase = "guess" | "reveal";
type Box = [number, number, number, number];
const FULL: Box = [0, 0, WORLD.width, WORLD.height];
const ZOOM = 2.4;

const Land = memo(function Land() {
  return (
    <g className={s.land}>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
});

export function AntipodeGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const projection = useMemo(() => mapProjection(), []);
  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const graticule = useMemo(() => pathGen(geoGraticule10()) ?? "", [pathGen]);
  const equator = useMemo(() => pathGen({ type: "LineString", coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, 0]) }) ?? "", [pathGen]);
  const outline = useMemo(() => pathGen({ type: "Sphere" }) ?? "", [pathGen]);

  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(-1);
  const [phase, setPhase] = useState<Phase>("guess");
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [target, setTarget] = useState<Box>(FULL);
  const view = useAnimatedViewBox(target, 600);

  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("guess");
  const pinRef = useRef<[number, number] | null>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const [coarse, setCoarse] = useState(false);

  // New round: reset during render so the old pin never flashes on the new city.
  if (shown !== index) {
    setShown(index);
    setPhase("guess");
    setPin(null);
    setTarget(FULL);
  }

  const round = rounds[index]!;
  const cityXY = useMemo(() => projection([round.city.lon, round.city.lat]) as [number, number], [projection, round]);
  const antiXY = useMemo(() => projection(antipodeOf(round.city)) as [number, number], [projection, round]);

  useEffect(() => setCoarse(window.matchMedia("(pointer: coarse)").matches), []);
  // Markers keep the same size on screen whatever the zoom or screen width.
  const [px, setPx] = useState(680);
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(el.clientWidth || 680));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "guess") return;
    const p = pinRef.current;
    const lonLat = p ? (projection.invert!(p) as [number, number]) : null;
    const a = scoreAnswer(round, lonLat, performance.now() - roundStart.current, onTargetStreak(answersRef.current));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    setTarget(FULL);
  }, [round, projection]);
  const lockRef = useRef(lockIn);
  lockRef.current = lockIn;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "guess";
    pinRef.current = null;
    const id = window.setTimeout(() => lockRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (phaseRef.current === "guess") {
        if (pinRef.current) lockRef.current();
      } else next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const zoomed = target[2] < WORLD.width - 1;
  const onMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "guess" || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    const xy: [number, number] = [p.x, p.y];
    const ll = projection.invert!(xy);
    if (!ll || !Number.isFinite(ll[0]) || Math.abs(projection(ll)![0] - xy[0]) > 1) return; // off the globe
    if (coarse && !zoomed) {
      const w = WORLD.width / ZOOM, h = WORLD.height / ZOOM;
      setTarget([Math.min(Math.max(0, xy[0] - w / 2), WORLD.width - w), Math.min(Math.max(0, xy[1] - h / 2), WORLD.height - h), w, h]);
      return;
    }
    pinRef.current = xy;
    setPin(xy);
  };

  const last = phase === "reveal" ? answers[index] : undefined;
  const k = (view[2] / px) * 1.25; // map units per screen pixel, a little larger than 1:1
  // Near the edge of the view the name leans inwards, so it is never cut off.
  const cityAt = (cityXY[0] - view[0]) / view[2];
  const labelSide = cityAt > 0.86 ? "end" : cityAt < 0.14 ? "start" : "middle";
  const streak = onTargetStreak(answers);
  const missLine = last?.pin ? pathGen({ type: "LineString", coordinates: [last.pin, antipodeOf(round.city)] }) ?? "" : "";

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "guess" ? <>Where is the other side of <b>{round.city.name}</b>?</> : verdict(last)}
        score={sumPoints(answers)}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.mapWrap} data-phase={phase}>
        <svg ref={svgRef} className={s.map} viewBox={view.join(" ")} onClick={onMapClick} role="img" aria-label={`World map. ${round.city.name} is marked. Tap its antipode.`} data-testid="antipode-map" data-anti={antiXY.map((v) => v.toFixed(1)).join(",")}>
          <path d={outline} className={s.sphere} />
          <path d={graticule} className={s.graticule} vectorEffect="non-scaling-stroke" />
          <Land />
          <path d={equator} className={s.equator} vectorEffect="non-scaling-stroke" />

          <g transform={`translate(${cityXY[0]} ${cityXY[1]}) scale(${k})`} className={s.city} key={`c${index}`}>
            <circle r={14} className={s.cityPulse} />
            <circle r={5.5} className={s.cityDot} />
            <text y={-12} className={s.label} style={{ textAnchor: labelSide }}>{round.city.name}</text>
          </g>

          {phase === "reveal" && missLine && <path d={missLine} className={s.miss} vectorEffect="non-scaling-stroke" />}
          {pin && (
            <g transform={`translate(${pin[0]} ${pin[1]}) scale(${k})`} className={s.pin}>
              <circle r={9} className={s.pinHalo} />
              <circle r={4.5} className={s.pinDot} />
            </g>
          )}
          {phase === "reveal" && (
            <g transform={`translate(${antiXY[0]} ${antiXY[1]}) scale(${k})`} className={s.target}>
              <circle r={16} className={s.pulse} />
              <circle r={6} className={s.targetDot} />
            </g>
          )}
        </svg>
        {phase === "guess" && zoomed && (
          <button type="button" className={s.zoomOut} onClick={() => setTarget(FULL)}>
            Zoom out
          </button>
        )}
        {phase === "guess" && !pin && <span className={s.mapHint}>{coarse && !zoomed ? "Tap to zoom in" : "Flip north and south, then half way round"}</span>}
        {phase === "reveal" && (
          <div className={s.where} key={`w${index}`}>
            <span className="eyebrow">Straight through from {round.city.name}</span>
            <b>{whereText(round.fact)}</b>
          </div>
        )}
      </div>

      {phase === "guess" ? (
        <div className={s.actions}>
          <button type="button" className={s.lock} disabled={!pin} onClick={lockIn}>
            Lock in
          </button>
          {streak >= 2 && <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span>}
        </div>
      ) : (
        <div className={s.result}>
          <div className={s.distance}>
            <span className="eyebrow">Off by</span>
            <span className={`${s.km} num`}>{last?.km == null ? "No pin" : formatKm(last.km)}</span>
          </div>
          <PointsLine
            points={last?.points ?? 0}
            parts={[`${last?.accuracyPoints ?? 0} accuracy`, `${last?.speedPoints ?? 0} speed`]}
            multiplier={last?.multiplier ?? 1}
            missText={last?.km == null ? "+0 · no pin" : "+0 · too far"}
          />
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}

function verdict(a: Answer | undefined) {
  if (!a || a.km === null) return "Out of time";
  if (a.km < 150) return "Bullseye";
  if (a.km < 500) return "Close";
  if (a.km < 1500) return "Right side of the world";
  return "Far off";
}
