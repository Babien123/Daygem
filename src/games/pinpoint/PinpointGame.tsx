"use client";

import { geoPath } from "d3-geo";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fromMap, toMap } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { type Box, growTo, MapBoard, mapGrid, MapPins, mapPoint } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, formatKm, mapProjection, onTargetStreak, ROUND_MS, ROUNDS, scoreAnswer, WORLD } from "./logic";
import s from "./Pinpoint.module.css";

type Phase = "guess" | "reveal";
/** What the camera looks at: the whole world, close in on a point, or both pins. */
type Look = { at: "world" } | { at: "point"; p: [number, number] } | { at: "pins"; pts: [number, number][] };
const WORLD_LOOK: Look = { at: "world" };
const ZOOM = 2.6;

export function PinpointGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const pathGen = useMemo(() => geoPath(mapProjection()), []);
  const grid = useMemo(mapGrid, []);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("guess");
  const [pin, setPin] = useState<[number, number] | null>(null); // map x,y
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [look, setLook] = useState<Look>(WORLD_LOOK);

  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("guess");
  const pinRef = useRef<[number, number] | null>(null);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const coarse = useRef(false);

  const round = rounds[index]!;
  const cityXY = useMemo(() => toMap([round.city.lon, round.city.lat]), [round]);

  useEffect(() => {
    coarse.current = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "guess") return;
    const p = pinRef.current;
    const lonLat = p ? fromMap(p) : null;
    const answer = scoreAnswer(round, lonLat, performance.now() - roundStart.current, onTargetStreak(answersRef.current));
    answersRef.current = [...answersRef.current, answer];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    // Frame both the pin and the answer.
    setLook({ at: "pins", pts: p ? [p, cityXY] : [cityXY] });
  }, [round, cityXY]);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "guess";
    pinRef.current = null;
    setPin(null);
    setPhase("guess");
    setLook(WORLD_LOOK);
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

  const zoomed = look.at === "point";

  const onMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "guess" || !svgRef.current) return;
    const xy = mapPoint(svgRef.current, e);
    if (!fromMap(xy)) return; // outside the edge of the globe
    // On touch screens the first tap zooms in so the pin can be placed precisely.
    if (coarse.current && !zoomed) {
      setLook({ at: "point", p: xy });
      return;
    }
    pinRef.current = xy;
    setPin(xy);
  };

  const score = answers.reduce((t, a) => t + a.points, 0);
  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  const streak = onTargetStreak(answers);
  const guessLine =
    last?.pin && phase === "reveal"
      ? pathGen({ type: "LineString", coordinates: [last.pin, [round.city.lon, round.city.lat]] }) ?? ""
      : "";

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "guess" ? (
            <>Drop the pin on <b className={s.name}>{round.city.name}</b></>
          ) : (
            <PointsLine
              points={last?.points ?? 0}
              parts={[`${last?.accuracyPoints ?? 0} accuracy`, `${last?.speedPoints ?? 0} speed`]}
              multiplier={last?.multiplier ?? 1}
              missText={last?.km == null ? "+0 · no pin" : "+0 · too far"}
            />
          )
        }
        score={score}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <MapBoard
        sea="ember"
        land="amber"
        className={s.board}
        view={(aspect) => viewOf(look, aspect)}
        ms={650}
        data-phase={phase}
        svgRef={svgRef}
        svgProps={{ className: s.map, onClick: onMapClick, role: "img", "aria-label": `World map. Place a pin on ${round.city.name}.` }}
        over={
          <>
            <div className={m.place} key={`c${index}`}>
              <b>{round.city.name}</b> {round.city.country}
            </div>
            {phase === "guess" && zoomed && (
              <div className={m.tools}>
                <button type="button" className={m.tool} onClick={() => setLook(WORLD_LOOK)}>
                  Zoom out
                </button>
              </div>
            )}
            {phase === "guess" && !pin && <span className={m.tap}>{coarse.current && !zoomed ? "Tap to zoom in" : "Tap the map to place your pin"}</span>}
            {last && (
              <>
                <span className={`${m.verdict} ${s.verdict}`} data-tone={last.km === null || last.km >= 1000 ? "bad" : last.km < 300 ? "good" : "near"}>
                  {verdict(last)}
                </span>
                <div className={m.place} data-at="bottom">
                  Distance <b>{last.km == null ? "No pin" : formatKm(last.km)}</b>
                </div>
              </>
            )}
          </>
        }
      >
        {(u, box) => (
          <>
            <path d={grid} className={m.grid} />
            {guessLine && <path d={guessLine} className={m.miss} />}
            <MapPins
              u={u}
              box={box}
              pins={[
                ...(pin ? [{ id: `p${pin.join()}`, x: pin[0], y: pin[1], tone: "ice" as const, size: 1.15 }] : []),
                ...(phase === "reveal" ? [{ id: `c${index}`, x: cityXY[0], y: cityXY[1], tone: "good" as const, size: 1.3, ring: true, delay: 360, label: round.city.name }] : []),
              ]}
            />
          </>
        )}
      </MapBoard>

      <div className={`${m.foot} ${s.foot}`}>
        {phase === "guess" && streak >= 2 && <span className={k.chip}>Combo <b>×{Math.min(1.5, 1 + streak * 0.1).toFixed(1)}</b></span>}
        {phase === "guess" ? (
          <button type="button" className={k.next} disabled={!pin} onClick={lockIn}>
            Lock in
          </button>
        ) : (
          <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
            {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        )}
      </div>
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

function viewOf(look: Look, aspect: number): Box {
  if (look.at === "world") return growTo([0, 0, WORLD.width, WORLD.height], aspect);
  if (look.at === "point") return clampBox(around(look.p, WORLD.width / ZOOM, aspect));
  // Smallest view with both pins in it, with room for the pins themselves.
  const xs = look.pts.map((p) => p[0]);
  const ys = look.pts.map((p) => p[1]);
  const w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.6, (Math.max(...ys) - Math.min(...ys)) * 1.9 * aspect, WORLD.width / 5);
  return clampBox(around([(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2], w, aspect));
}

const around = ([x, y]: [number, number], w: number, aspect: number): Box => [x - w / 2, y - w / aspect / 2, w, w / aspect];

/** Keeps a view on the map, or in the middle of it in the direction where it is larger. */
function clampBox([x, y, w, h]: Box): Box {
  const keep = (v: number, size: number, all: number) => (size >= all ? (all - size) / 2 : Math.min(Math.max(0, v), all - size));
  return [keep(x, w, WORLD.width), keep(y, h, WORLD.height), w, h];
}
