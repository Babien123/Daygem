"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import landData from "@/games/data/dropin-land.json";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import { formatKm } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, PERFECT_KM, ROUND_MS, ROUNDS, scoreDrop } from "./logic";
import s from "./DropIn.module.css";

type Phase = "drag" | "reveal";

/** One borderless landmass (Natural Earth's land layer), so no seam hints where a country was. */
const Land = memo(function Land() {
  return <path d={(landData as { d: string }).d} className={s.land} />;
});

export function DropInGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(-1);
  const [phase, setPhase] = useState<Phase>("drag");
  const [at, setAt] = useState<[number, number]>(rounds[0]!.start);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [dragging, setDragging] = useState(false);
  const answersRef = useRef<Answer[]>([]);
  const atRef = useRef<[number, number]>(rounds[0]!.start);
  const movedRef = useRef(false);
  const phaseRef = useRef<Phase>("drag");
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: [number, number] } | null>(null);
  const r = rounds[index]!;

  if (shown !== index) {
    setShown(index);
    setPhase("drag");
    setAt(r.start);
  }

  const drop = useCallback(() => {
    if (phaseRef.current !== "drag") return;
    const a = scoreDrop(r, atRef.current, movedRef.current, performance.now() - roundStart.current, streakOf(answersRef.current, (x) => x.onTarget));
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
    atRef.current = rounds[index]!.start;
    movedRef.current = false;
    const id = window.setTimeout(() => dropRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, rounds]);

  const move = (p: [number, number]) => {
    const [x, y, w, h] = r.view;
    const q: [number, number] = [Math.min(Math.max(p[0], x), x + w), Math.min(Math.max(p[1], y), y + h)];
    atRef.current = q;
    movedRef.current = true;
    setAt(q);
  };

  /** Screen pixels → world units at the current zoom. */
  const scale = () => {
    const el = svgRef.current;
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    return Math.max(r.view[2] / rect.width, r.view[3] / rect.height);
  };

  const onDown = (e: React.PointerEvent) => {
    if (phaseRef.current !== "drag") return;
    e.preventDefault();
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or already-released pointers can't be captured; dragging still works.
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: atRef.current };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || phaseRef.current !== "drag") return;
    const k = scale();
    move([d.from[0] + (e.clientX - d.x) * k, d.from[1] + (e.clientY - d.y) * k]);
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
        const step = r.view[2] * (e.shiftKey ? 0.002 : 0.012);
        move([atRef.current[0] + dir[0]! * step, atRef.current[1] + dir[1]! * step]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const vb = useAnimatedViewBox(r.view, 700);
  const unit = vb[2] / 100;
  const shownAt = phase === "reveal" ? r.piece.c : at;
  const dx = shownAt[0] - r.piece.c[0];
  const dy = shownAt[1] - r.piece.c[1];
  const ghost = a ? [a.at[0] - r.piece.c[0], a.at[1] - r.piece.c[1]] : null;
  const streak = streakOf(answers, (x) => x.onTarget);

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "drag" ? <>Put <b>{r.piece.label}</b> back on the map</> : verdict(a)}
        score={sumPoints(answers)}
        timer={phase === "drag" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.stage} data-phase={phase} data-dragging={dragging || undefined}>
        <svg
          ref={svgRef}
          viewBox={vb.join(" ")}
          className={s.map}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label={`Map with no borders. Drag ${r.piece.label} into place, or use the arrow keys, then press Drop.`}
          data-testid="dropin-map"
          data-target={r.piece.c.join(",")}
          data-at={at.map((v) => v.toFixed(2)).join(",")}
        >
          <Land />
          {ghost && a?.moved && <path d={r.piece.d} transform={`translate(${ghost[0]} ${ghost[1]})`} className={s.ghost} style={{ strokeWidth: unit * 0.25 }} />}
          <g key={`p${index}`} className={s.piece} style={{ transform: `translate(${dx}px, ${dy}px)` }}>
            <path d={r.piece.d} style={{ strokeWidth: unit * 0.3 }} />
          </g>
          {phase === "reveal" && (
            <text x={r.piece.c[0]} y={r.piece.box[1] - unit * 1.6} className={s.name} style={{ fontSize: unit * 3.2, strokeWidth: unit * 3.2 * 0.22 }} textAnchor="middle">
              {r.piece.label}
            </text>
          )}
        </svg>
        {phase === "drag" && !dragging && answers.length === 0 && <span className={s.hint}>Drag anywhere to move the piece</span>}
      </div>

      {phase === "drag" ? (
        <div className={s.actions}>
          <button type="button" className={s.lock} onClick={drop}>
            Drop
          </button>
          {streak >= 2 && <span className={s.combo}>Combo × {comboMultiplier(streak).toFixed(1)}</span>}
        </div>
      ) : (
        <div className={s.result}>
          <div className={s.distance}>
            <span className="eyebrow">Off by</span>
            <span className={`${s.km} num`}>{a?.moved ? formatKm(a.km) : "Not moved"}</span>
          </div>
          <PointsLine points={a?.points ?? 0} parts={[`${a?.accuracyPoints ?? 0} accuracy`, `${a?.speedPoints ?? 0} speed`]} multiplier={a?.multiplier ?? 1} missText={a?.moved ? "+0 · too far" : "+0 · not moved"} />
          <button type="button" className={s.next} onClick={next} autoFocus>
            {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}

function verdict(a: Answer | undefined) {
  if (!a || !a.moved) return "Out of time";
  if (a.km <= PERFECT_KM) return "Perfect fit";
  if (a.km <= 150) return "Snug";
  if (a.km <= 500) return "Close";
  return "Far off";
}
