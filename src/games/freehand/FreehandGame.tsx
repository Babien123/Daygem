"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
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
  /** What you drew, for the little pictures beside the board. */
  const [drawings, setDrawings] = useState<Pt[][]>([]);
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
    // The drawing sits in the middle of the board, whatever its shape; you can draw on all of it.
    const m = svgRef.current!.getScreenCTM()!;
    return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d };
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
    setDrawings((d) => [...d, resample(pts, 72)]);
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
  const resampled = phase === "result" ? resample(stroke) : null;
  const shown = phase === "result" ? current?.percent ?? 0 : live;
  const head = phase === "drawing" ? stroke[stroke.length - 1] : undefined;
  const line = stroke.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const at = phase === "result" && fit ? readoutAt(fit, shape.sides) : { x: 0, y: 0 };
  // There is no room for words in a triangle: they would lie on the very lines they are about.
  const word = phase === "result" && shown !== null && (
    <span className={`${s.verdict} ${shape.sides === 3 ? s.corner : ""}`} data-tone={markOf(shown)}>
      {verdict(shown)}
    </span>
  );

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
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-phase={phase}>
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
                <circle cx="10" cy="10" r="1.3" className={s.dot} />
              </pattern>
            </defs>
            <rect x={-VIEW * 2} y={-VIEW * 2} width={VIEW * 5} height={VIEW * 5} fill="url(#fh-dots)" />
            {/* Before you start, a pencil shows what to draw. */}
            {phase !== "result" && stroke.length === 0 && (
              <g key={shape.id} className={s.show} style={{ "--path": `path("${ghostPath(shape.sides)}")` } as CSSProperties}>
                <path d={ghostPath(shape.sides)} className={s.ghost} />
                <path d={ghostPath(shape.sides)} pathLength={1} className={s.trace} />
                <g className={s.tracer}>
                  <Pencil />
                </g>
              </g>
            )}
            {fit && phase === "result" && <polyline className={s.ideal} points={idealOutline(fit, shape.sides).map((p) => `${p.x},${p.y}`).join(" ")} />}
            {phase === "result" && resampled && fit
              ? resampled.slice(1).map((p, i) => {
                  const a = resampled[i]!;
                  return <line key={i} x1={a.x} y1={a.y} x2={p.x} y2={p.y} className={s.seg} style={{ animationDelay: `${i * 3}ms` }} data-tone={toneOf(fit.deviations[Math.min(i, fit.deviations.length - 1)] ?? 0)} />;
                })
              : stroke.length > 1 && (
                  <g className={s.stroke}>
                    <polyline points={line} />
                    <polyline points={line} />
                    <polyline points={line} />
                  </g>
                )}
            {head && stroke[0] && (
              <>
                <g transform={`translate(${stroke[0].x} ${stroke[0].y})`}>
                  <circle r="9" className={s.startRing} />
                  <circle r="5" className={s.start} />
                </g>
                <g transform={`translate(${head.x} ${head.y})`}>
                  <Pencil />
                </g>
              </>
            )}
          </svg>
          <div className={s.readout} data-phase={phase} data-testid="freehand-percent" aria-live="polite" style={{ "--dx": at.x, "--dy": at.y } as CSSProperties}>
            {shown === null ? (
              <span className={s.readHint} data-note={note ? true : undefined} key={note ?? ""}>
                {note ?? "One stroke. Lift to finish."}
              </span>
            ) : (
              <>
                <span className={s.pct}>
                  {shown.toFixed(1)}
                  <small>%</small>
                </span>
                {shape.sides !== 3 && word}
              </>
            )}
          </div>
          {shape.sides === 3 && word}
        </div>

        <div>
          <div className={s.gallery}>
            {SHAPES.map((sh, i) => {
              const done = attempts[i];
              return (
                <div key={sh.id} className={`${done ? k.tile : k.slot} ${s.pic}`} data-tone={done ? markOf(done.percent) : undefined} data-now={(!done && i === round) || undefined}>
                  <svg viewBox="-60 -60 120 120" aria-hidden>
                    {done && drawings[i] ? <polyline points={small(drawings[i]!)} /> : <path d={ghostPath(sh.sides, 0, 44)} />}
                  </svg>
                  {done && <b>{done.percent.toFixed(1)}%</b>}
                </div>
              );
            })}
          </div>
          <div className={s.foot}>
            {phase === "result" ? (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {last ? "See results" : "Next shape"} →
              </button>
            ) : (
              <p className={k.hint}>Score: how close to a perfect shape, fitted to your drawing.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** Where the number stands, from the middle of the board: inside what you drew, towards the wide end of a triangle. Next to it when it is small. */
function readoutAt(fit: Fit, sides: number) {
  const ys = idealOutline(fit, sides).map((p) => p.y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const y = fit.size >= (sides === 3 ? 60 : 80) ? fit.centre.y - (top + bottom - 2 * fit.centre.y) / 4 : bottom + 132 <= VIEW ? bottom + 74 : top - 74;
  return { x: clamp(fit.centre.x - VIEW / 2, 95), y: clamp(y - VIEW / 2, 140) };
}

const markOf = (p: number) => (p >= 88 ? "good" : p >= 65 ? "near" : "bad");

function verdict(p: number) {
  if (p >= 97) return "Machine-like.";
  if (p >= 93) return "Excellent.";
  if (p >= 88) return "Very good.";
  if (p >= 80) return "Decent.";
  if (p >= 65) return "Wobbly.";
  return "Rough.";
}

/** The shape to draw, as a path round (c, c), starting at the top (the square at its upper left corner). */
function ghostPath(sides: number, c = 200, r = 130): string {
  if (sides === 0) return `M${c} ${c - r}A${r} ${r} 0 1 1 ${c - 0.1} ${c - r}Z`;
  const R = sides === 3 ? r * 1.12 : r * 1.2;
  const off = sides === 3 ? r * 0.16 : 0;
  return `M${Array.from({ length: sides }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / sides - (sides === 4 ? Math.PI / 4 : 0);
    return `${(c + R * Math.cos(a)).toFixed(1)} ${(c + off + R * Math.sin(a)).toFixed(1)}`;
  }).join("L")}Z`;
}

/** A drawing fitted into its little picture. */
function small(pts: Pt[]): string {
  const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  const f = 88 / Math.max(x1 - x0, y1 - y0, 1);
  return pts.map((p) => `${((p.x - (x0 + x1) / 2) * f).toFixed(1)},${((p.y - (y0 + y1) / 2) * f).toFixed(1)}`).join(" ");
}

/** The pencil, its tip at (0, 0). */
function Pencil() {
  return (
    <g transform="rotate(38)" className={s.pencil}>
      <path d="M0 0L-7 -19H7Z" fill="#ffe1b8" />
      <path d="M0 0L-2.7 -7.4H2.7Z" fill="#4338d8" />
      <path d="M-7 -19H-2.4V-80H-7Z" fill="#ffc94a" />
      <path d="M-2.4 -19H2.4V-80H-2.4Z" fill="#ff9d2e" />
      <path d="M2.4 -19H7V-80H2.4Z" fill="#e8721a" />
      <path d="M-7 -80H7V-87H-7Z" fill="#9fd8ff" />
      <path d="M-7 -87H7V-95A4 4 0 0 0 3 -99H-3A4 4 0 0 0 -7 -95Z" fill="#ff76b6" />
      <path d="M0 0L-7 -19V-95A4 4 0 0 1 -3 -99H3A4 4 0 0 1 7 -95V-19Z" className={s.pencilEdge} />
    </g>
  );
}
