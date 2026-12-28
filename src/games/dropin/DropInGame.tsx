"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import landData from "@/games/data/dropin-land.json";
import { WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { type Box, coastOf, growTo, LandBase, Lifted, MapBoard, mapGrid } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { formatKm } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ON_TARGET_KM, PERFECT_KM, type Round, ROUND_MS, ROUNDS, scoreDrop } from "./logic";
import s from "./DropIn.module.css";

type Phase = "drag" | "reveal";
type Point = [number, number];

/** One borderless landmass (Natural Earth's land layer), so no seam hints where a country was. */
const LAND = (landData as { d: string }).d;
const COAST = coastOf(LAND);
const Land = memo(function Land() {
  return (
    <g className={m.land}>
      <path d={LAND} stroke="none" className={s.land} />
    </g>
  );
});

/**
 * The map window in the board's own shape: as much map as the round asks for, with the empty place equally far from the
 * middle. A tall phone board shows less to the sides and more up and down, so the piece is as big as on a computer.
 */
function viewFor({ view: [x, y, w, h], piece: { c, box } }: Round, aspect: number): Box {
  const width = Math.max(Math.sqrt(w * h * aspect), (box[2] - box[0]) * 1.8, (box[3] - box[1]) * 1.9 * aspect);
  const size = Math.min(width, WORLD.width, Math.max(WORLD.height * aspect, w));
  const keep = (v: number, len: number, all: number) => (len >= all ? (all - len) / 2 : Math.min(Math.max(0, v), all - len));
  return growTo([keep(c[0] - ((c[0] - x) / w) * size, size, WORLD.width), keep(c[1] - ((c[1] - y) / h) * (size / aspect), size / aspect, WORLD.height), size, size / aspect], aspect);
}

/** Where the piece waits: in the corner of the window farthest from its place, all of it in the picture. */
function startFor({ piece: { c, box } }: Round, [x, y, w, h]: Box, px: number): Point {
  const [l, t, r, b] = [c[0] - box[0], c[1] - box[1], box[2] - c[0], box[3] - c[1]];
  const pad = 22 * px;
  const xs = [x + l + pad, x + w - r - pad];
  const ys = [y + t + pad, y + h - b - pad * 3.4]; // clear of the hint along the bottom
  const far = (p: Point) => Math.hypot(p[0] - c[0], p[1] - c[1]);
  return xs.flatMap((cx) => ys.map((cy): Point => [cx, cy])).sort((a, z) => far(z) - far(a))[0]!;
}

export function DropInGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const grid = useMemo(mapGrid, []);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(-1);
  const [phase, setPhase] = useState<Phase>("drag");
  const [moved, setMoved] = useState<Point | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [dragging, setDragging] = useState(false);
  const [boardRef, size] = useSize();
  const answersRef = useRef<Answer[]>([]);
  const phaseRef = useRef<Phase>("drag");
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: Point } | null>(null);
  const r = rounds[index]!;

  if (shown !== index) {
    setShown(index);
    setPhase("drag");
    setMoved(null);
  }

  const aspect = size.h ? size.w / size.h : 1.6;
  const view = viewFor(r, aspect);
  const at = moved ?? startFor(r, view, view[2] / (size.w || 600));
  const now = useRef({ at, moved: false, view });
  now.current = { at, moved: !!moved, view };

  const drop = useCallback(() => {
    if (phaseRef.current !== "drag") return;
    const a = scoreDrop(r, now.current.at, now.current.moved, performance.now() - roundStart.current, streakOf(answersRef.current, (x) => x.onTarget));
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    phaseRef.current = "reveal";
    drag.current = null;
    setDragging(false);
    setPhase("reveal");
  }, [r]);
  const dropRef = useRef(drop);
  dropRef.current = drop;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    roundStart.current = performance.now();
    phaseRef.current = "drag";
    const id = window.setTimeout(() => dropRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const move = (p: Point) => {
    const [x, y, w, h] = now.current.view;
    const q: Point = [Math.min(Math.max(p[0], x), x + w), Math.min(Math.max(p[1], y), y + h)];
    now.current = { ...now.current, at: q, moved: true };
    setMoved(q);
  };

  const onDown = (e: React.PointerEvent) => {
    if (phaseRef.current !== "drag") return;
    e.preventDefault();
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or already-released pointers can't be captured; dragging still works.
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: now.current.at };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || phaseRef.current !== "drag") return;
    const px = 1 / (svgRef.current?.getScreenCTM()?.a || 1); // map units in a screen pixel
    move([d.from[0] + (e.clientX - d.x) * px, d.from[1] + (e.clientY - d.y) * px]);
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
    setDragging(false);
  };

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
      if (e.key === "Enter") {
        e.preventDefault();
        if (phaseRef.current === "drag") dropRef.current();
        else next();
        return;
      }
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (dir && phaseRef.current === "drag") {
        e.preventDefault();
        const step = now.current.view[2] * (e.shiftKey ? 0.002 : 0.012);
        move([now.current.at[0] + dir[0]! * step, now.current.at[1] + dir[1]! * step]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const c = r.piece.c;
  const [px, py] = a ? c : at;
  const streak = streakOf(answers, (x) => x.onTarget);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          a ? (
            <PointsLine points={a.points} parts={[`${a.accuracyPoints} accuracy`, `${a.speedPoints} speed`]} multiplier={a.multiplier} missText={a.moved ? "+0 · too far" : "+0 · not moved"} />
          ) : (
            <>Put <b className={s.what}>{r.piece.label}</b> back on the map</>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "drag" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div ref={boardRef} className={s.wrap}>
        <MapBoard
          sea="ice"
          land="green"
          countries={false}
          className={s.board}
          view={() => view}
          ms={700}
          data-phase={phase}
          data-dragging={dragging || undefined}
          svgRef={svgRef}
          svgProps={{
            className: s.map,
            onPointerDown: onDown,
            onPointerMove: onMove,
            onPointerUp: onUp,
            onPointerCancel: onUp,
            role: "img",
            "aria-label": `Map with no borders. Drag ${r.piece.label} into place, or use the arrow keys, then press Drop.`,
            "data-testid": "dropin-map",
            "data-target": c.join(","),
            "data-at": at.map((v) => v.toFixed(2)).join(","),
          }}
          over={
            <>
              {phase === "drag" && !moved && <span className={m.tap}>Drag anywhere to move the piece</span>}
              {a && (
                <>
                  <span className={m.verdict} data-tone={a.onTarget ? "good" : a.moved && a.km <= 500 ? "near" : "bad"}>
                    {verdict(a)}
                  </span>
                  <div className={m.place} data-at="bottom">
                    Off by <b>{a.moved ? formatKm(a.km) : "not moved"}</b>
                  </div>
                </>
              )}
            </>
          }
        >
          {(u) => (
            <>
              <LandBase coast={COAST} u={u} />
              <Land />
              <path d={grid} className={m.grid} />
              {a && <path d={r.piece.d} className={s.hole} />}
              <g key={`p${index}`} className={s.piece} style={{ transform: `translate(${px - c[0]}px, ${py - c[1]}px)` }}>
                {/* The lit face lies exactly where the piece is; its edge and shadow hang below it. */}
                <g transform={`translate(0 ${((a ? 4 : dragging ? 10 : 7) * u).toFixed(3)})`}>
                  <Lifted key={phase} d={r.piece.d} u={u} hue={a ? "gold" : "orange"} lift={a ? 4 : dragging ? 10 : 7} />
                </g>
              </g>
              {a?.moved && a.km > PERFECT_KM && (
                <>
                  <path d={r.piece.d} transform={`translate(${a.at[0] - c[0]} ${a.at[1] - c[1]})`} className={s.ghost} />
                  <path d={`M${a.at.join()}L${c.join()}`} className={m.miss} />
                </>
              )}
              {a && (
                <g transform={`translate(${c[0]} ${r.piece.box[1]}) scale(${u})`}>
                  <text y={-12} className={m.name}>
                    {r.piece.label}
                  </text>
                </g>
              )}
            </>
          )}
        </MapBoard>
      </div>

      <div className={`${m.foot} ${s.foot}`}>
        {phase === "drag" && streak >= 2 && <span className={k.chip}>Combo <b>×{comboMultiplier(streak).toFixed(1)}</b></span>}
        {phase === "drag" ? (
          <button type="button" className={k.next} disabled={!moved} onClick={drop}>
            Drop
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

function verdict(a: Answer) {
  if (!a.moved) return "Out of time";
  if (a.km <= PERFECT_KM) return "Perfect fit";
  if (a.km <= ON_TARGET_KM) return "Snug";
  if (a.km <= 500) return "Close";
  return "Far off";
}
