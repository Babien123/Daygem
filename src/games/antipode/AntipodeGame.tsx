"use client";

import { geoPath } from "d3-geo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fromMap, toMap } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { type Box, growTo, MapBoard, mapGrid, MapPins, mapPoint } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { formatKm, mapProjection, WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, antipodeOf, createRounds, onTargetStreak, ROUND_MS, ROUNDS, scoreAnswer, whereText } from "./logic";
import s from "./Antipode.module.css";

type Phase = "guess" | "reveal";
const FULL: Box = [0, 0, WORLD.width, WORLD.height];
const ZOOM = 2.4;

export function AntipodeGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const pathGen = useMemo(() => geoPath(mapProjection()), []);
  const grid = useMemo(mapGrid, []);
  const equator = useMemo(() => pathGen({ type: "LineString", coordinates: Array.from({ length: 73 }, (_, k) => [-180 + k * 5, 0]) }) ?? "", [pathGen]);

  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(-1);
  const [phase, setPhase] = useState<Phase>("guess");
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  /** Where the player has zoomed in, if they have. */
  const [near, setNear] = useState<[number, number] | null>(null);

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
    setNear(null);
  }

  const round = rounds[index]!;
  const cityXY = useMemo(() => toMap([round.city.lon, round.city.lat]), [round]);
  const antiXY = useMemo(() => toMap(antipodeOf(round.city)), [round]);

  useEffect(() => setCoarse(window.matchMedia("(pointer: coarse)").matches), []);

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "guess") return;
    const p = pinRef.current;
    const lonLat = p ? fromMap(p) : null;
    const a = scoreAnswer(round, lonLat, performance.now() - roundStart.current, onTargetStreak(answersRef.current));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    setPhase("reveal");
    setNear(null);
  }, [round]);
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

  const onMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "guess" || !svgRef.current) return;
    const xy = mapPoint(svgRef.current, e);
    if (!fromMap(xy)) return; // off the globe
    if (coarse && !near) {
      setNear(xy);
      return;
    }
    pinRef.current = xy;
    setPin(xy);
  };
  const view = (aspect: number): Box => {
    if (!near) return growTo(FULL, aspect);
    const w = WORLD.width / ZOOM;
    const h = w / aspect;
    const keep = (v: number, size: number, all: number) => (size >= all ? (all - size) / 2 : Math.min(Math.max(0, v), all - size));
    return [keep(near[0] - w / 2, w, WORLD.width), keep(near[1] - h / 2, h, WORLD.height), w, h];
  };

  const last = phase === "reveal" ? answers[index] : undefined;
  const streak = onTargetStreak(answers);
  const missLine = last?.pin ? pathGen({ type: "LineString", coordinates: [last.pin, antipodeOf(round.city)] }) ?? "" : "";

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "guess" ? (
            <>Where is the other side of <b className={s.name}>{round.city.name}</b>?</>
          ) : (
            <PointsLine
              points={last?.points ?? 0}
              parts={[`${last?.accuracyPoints ?? 0} accuracy`, `${last?.speedPoints ?? 0} speed`]}
              multiplier={last?.multiplier ?? 1}
              missText={last?.km == null ? "+0 · no pin" : "+0 · too far"}
            />
          )
        }
        score={sumPoints(answers)}
        timer={phase === "guess" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <MapBoard
        sea="teal"
        land="green"
        className={s.board}
        view={view}
        ms={600}
        data-phase={phase}
        svgRef={svgRef}
        svgProps={{ className: s.map, onClick: onMapClick, role: "img", "aria-label": `World map. ${round.city.name} is marked. Tap its antipode.`, "data-testid": "antipode-map", "data-anti": antiXY.map((v) => v.toFixed(2)).join(",") }}
        over={
          <>
            {phase === "guess" && near && (
              <div className={m.tools}>
                <button type="button" className={m.tool} onClick={() => setNear(null)}>
                  Zoom out
                </button>
              </div>
            )}
            {phase === "guess" && !pin && <span className={m.tap}>{coarse && !near ? "Tap to zoom in" : "Flip north and south, then half way round"}</span>}
            {last && (
              <>
                <span className={m.verdict} data-tone={last.km === null || last.km >= 1500 ? "bad" : last.km < 500 ? "good" : "near"}>
                  {verdict(last)}
                </span>
                <div className={`${m.place} ${s.where}`} data-at="bottom">
                  <span>
                    Off by <b>{last.km == null ? "No pin" : formatKm(last.km)}</b>
                  </span>
                  <span className={s.through}>Straight through from {round.city.name}: {whereText(round.fact).replace(/^(In|Open)/, (w) => w.toLowerCase())}</span>
                </div>
              </>
            )}
          </>
        }
      >
        {(u, box) => (
          <>
            <path d={grid} className={m.grid} />
            <path d={equator} className={s.equator} />
            {missLine && <path d={missLine} className={m.miss} />}
            <MapPins
              u={u}
              box={box}
              pins={[
                { id: `c${index}`, x: cityXY[0], y: cityXY[1], tone: "orange", size: 1.15, ring: true, label: round.city.name },
                ...(pin ? [{ id: `p${pin.join()}`, x: pin[0], y: pin[1], tone: "violet" as const, size: 1.15 }] : []),
                ...(phase === "reveal" ? [{ id: `a${index}`, x: antiXY[0], y: antiXY[1], tone: "gold" as const, size: 1.3, ring: true, delay: 360 }] : []),
              ]}
            />
          </>
        )}
      </MapBoard>

      <div className={`${m.foot} ${s.foot}`}>
        {phase === "guess" && streak >= 2 && <span className={k.chip}>Combo <b>×{comboMultiplier(streak).toFixed(1)}</b></span>}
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
  if (a.km < 150) return "Bullseye";
  if (a.km < 500) return "Close";
  if (a.km < 1500) return "Right side of the world";
  return "Far off";
}
