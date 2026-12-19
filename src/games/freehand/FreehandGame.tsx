"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Attempt, evaluate, type Fit, idealOutline, type Pt, resample, scoreAttempt, SHAPES } from "./logic";
import s from "./Freehand.module.css";

type Phase = "draw" | "drawing" | "result";
const VIEW = 400;
const MIN_SIZE = 45;

const INVALID_TEXT: Record<NonNullable<Fit["invalid"]>, string> = {
  "too-small": "Too small. Use more of the board.",
  "not-closed": "Close the loop: finish where you started.",
  "not-around": "That isn't a closed shape. Go all the way round.",
};

function toneOf(dev: number): "good" | "ok" | "off" {
  const a = Math.abs(dev);
  return a < 0.025 ? "good" : a < 0.07 ? "ok" : "off";
}

export function FreehandGame({ seed: _seed, onFinish }: GameViewProps) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("draw");
  const [stroke, setStroke] = useState<Pt[]>([]);
  const [live, setLive] = useState<number | null>(null);
  const [fit, setFit] = useState<Fit | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const attemptsRef = useRef<Attempt[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<Pt[]>([]);
  const raf = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const shape = SHAPES[round]!;
  const last = round === SHAPES.length - 1;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const toLocal = (e: React.PointerEvent): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW, y: ((e.clientY - r.top) / r.height) * VIEW };
  };

  const down = (e: React.PointerEvent) => {
    if (phase === "result") return;
    e.preventDefault();
    svgRef.current?.setPointerCapture?.(e.pointerId);
    strokeRef.current = [toLocal(e)];
    setStroke(strokeRef.current);
    setLive(null);
    setNote(null);
    setPhase("drawing");
  };

  const move = (e: React.PointerEvent) => {
    if (phase !== "drawing") return;
    const p = toLocal(e);
    const prev = strokeRef.current[strokeRef.current.length - 1];
    if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 1.5) return;
    strokeRef.current = [...strokeRef.current, p];
    if (!raf.current) {
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        const pts = strokeRef.current;
        setStroke(pts);
        if (pts.length > 25) {
          const f = evaluate(pts, shape.sides, 0);
          // Live readout: how well the stroke so far fits the shape. Closure is judged on release.
          setLive(f.size >= MIN_SIZE * 0.5 ? f.raw : null);
        }
      });
    }
  };

  const up = () => {
    if (phase !== "drawing") return;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    const pts = strokeRef.current;
    setStroke(pts);
    const f = evaluate(pts, shape.sides, MIN_SIZE);
    if (pts.length < 12 || f.invalid) {
      setNote(INVALID_TEXT[f.invalid ?? "too-small"]);
      setStroke([]);
      setLive(null);
      setPhase("draw");
      return;
    }
    const a = scoreAttempt(f);
    attemptsRef.current = [...attemptsRef.current, a];
    setAttempts(attemptsRef.current);
    setFit(f);
    setPhase("result");
  };

  const next = useCallback(() => {
    if (last) {
      if (finished.current) return;
      finished.current = true;
      const all = attemptsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
      return;
    }
    setRound((r) => r + 1);
    setStroke([]);
    setFit(null);
    setLive(null);
    setPhase("draw");
    scrollGameIntoView(rootRef.current);
  }, [last, onFinish]);

  const current = attempts[round];
  const best = attempts.reduce((m, a) => Math.max(m, a.percent), 0);
  const resampled = phase === "result" ? resample(stroke) : null;
  const shown = phase === "result" ? current?.percent ?? 0 : live;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={round + 1}
        rounds={SHAPES.length}
        label="Shape"
        prompt={
          phase === "result" ? (
            <PointsLine points={current?.points ?? 0} parts={[`${(current?.percent ?? 0).toFixed(1)}% perfect`]} multiplier={1} missText="Below 50%: +0" />
          ) : (
            <>Draw a {shape.name.replace(" (one more)", "")}</>
          )
        }
        score={sumPoints(attempts)}
        timer={null}
      />
      <div className={s.boardWrap}>
        <svg
          ref={svgRef}
          className={s.board}
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          data-testid="freehand-board"
          data-phase={phase}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label={`Drawing board: draw a ${shape.name}`}
        >
          <defs>
            <pattern id="fh-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1" fill="rgba(255,255,255,0.08)" />
            </pattern>
          </defs>
          <rect width={VIEW} height={VIEW} fill="url(#fh-dots)" />
          {phase !== "result" && stroke.length === 0 && (
            <g className={s.ghost} key={shape.id}>
              <GhostShape sides={shape.sides} />
            </g>
          )}
          {fit && phase === "result" && (
            <polyline className={s.ideal} points={idealOutline(fit, shape.sides).map((p) => `${p.x},${p.y}`).join(" ")} />
          )}
          {phase === "result" && resampled && fit
            ? resampled.slice(1).map((p, i) => {
                const a = resampled[i]!;
                return <line key={i} x1={a.x} y1={a.y} x2={p.x} y2={p.y} className={s.seg} data-tone={toneOf(fit.deviations[Math.min(i, fit.deviations.length - 1)] ?? 0)} />;
              })
            : stroke.length > 1 && <polyline className={s.stroke} points={stroke.map((p) => `${p.x},${p.y}`).join(" ")} />}
        </svg>
        <div className={s.readout} data-phase={phase} data-testid="freehand-percent" aria-live="polite">
          {shown === null ? (
            <span className={s.readHint}>{note ?? "One stroke. Lift to finish."}</span>
          ) : (
            <>
              <span className={`${s.pct} num`} data-tone={shown >= 90 ? "good" : shown >= 75 ? "ok" : "off"}>
                {shown.toFixed(1)}
                <small>%</small>
              </span>
              {phase === "result" && <span className={s.readHint}>{verdict(shown)}</span>}
            </>
          )}
        </div>
      </div>
      <div className={s.footer}>
        <span className={s.meta}>{best > 0 ? `Best so far ${best.toFixed(1)}%` : "Score: how close to a perfect shape, fitted to your drawing"}</span>
        {phase === "result" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {last ? "See results" : "Next shape"} →
          </button>
        )}
      </div>
    </div>
  );
}

function verdict(p: number) {
  if (p >= 97) return "Machine-like.";
  if (p >= 93) return "Excellent.";
  if (p >= 88) return "Very good.";
  if (p >= 80) return "Decent.";
  if (p >= 65) return "Wobbly.";
  return "That's a rough one.";
}

function GhostShape({ sides }: { sides: number }) {
  const c = 200;
  const r = 130;
  if (sides === 0) return <circle cx={c} cy={c} r={r} />;
  const R = r;
  const pts = Array.from({ length: sides }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / sides + (sides === 4 ? Math.PI / 4 : 0);
    return `${c + R * Math.cos(a)},${c + R * Math.sin(a)}`;
  });
  return <polygon points={pts.join(" ")} />;
}
