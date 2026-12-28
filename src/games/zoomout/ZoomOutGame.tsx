"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, kmBetween, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { CoastLines, Lifted, mapPaint } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { mapProjection } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, BASE, type Camera, cameraAt, createRounds, labelOf, niceKm, patchOpacity, ROUND_MS, ROUNDS, type Round, scoreAnswer, ZOOM_MS } from "./logic";
import s from "./ZoomOut.module.css";

type Phase = "zoom" | "reveal";

const proj = mapProjection();

/** Kilometres per map unit around the middle of the view. */
function kmPerUnit(c: Camera): number {
  const a = proj.invert?.([c.cx - 0.5, c.cy]);
  const b = proj.invert?.([c.cx + 0.5, c.cy]);
  if (!a || !b || !Number.isFinite(a[0]) || !Number.isFinite(b[0])) return 34;
  return kmBetween(a as [number, number], b as [number, number]);
}

const viewBoxOf = (c: Camera) => `${(c.cx - c.w / 2).toFixed(3)} ${(c.cy - c.w / 2).toFixed(3)} ${c.w.toFixed(3)} ${c.w.toFixed(3)}`;

/** The thick edge under the land keeps its height on screen, so the camera moves it (see draw). */
const EDGE_PX = 4;
const PAINT = mapPaint("ice", "green");
const SHAPES = new Map(WORLD.countries.map((c) => [c.name, c.d]));

const Land = memo(function Land({ hit, edge }: { hit: string; edge: React.Ref<SVGGElement> }) {
  return (
    <>
      <g ref={edge}>
        <CoastLines look="edge" />
      </g>
      <CoastLines look="coast" />
      <g className={m.land}>
        {WORLD.countries.map((c) => c.name !== hit && <path key={c.name} d={c.d} />)}
        <path d={SHAPES.get(hit)} className={s.hit} />
      </g>
    </>
  );
});

/** The same land in finer detail round the spot the camera starts at. */
const Patch = memo(function Patch({ r, edge }: { r: Round; edge: React.Ref<SVGGElement> }) {
  const { x, y, side, land } = r.spot;
  const shapes = land.map((p) => <path key={p.n} d={p.d} />);
  return (
    <>
      <rect x={x - side / 2} y={y - side / 2} width={side} height={side} className={s.sea} />
      <g transform="scale(0.01)">
        <g className={m.shallow}>{shapes}</g>
        <g ref={edge} className={`${m.edge} ${s.patchEdge}`}>{shapes}</g>
        <g className={m.coast}>{shapes}</g>
        <g className={m.land}>
          {land.map((p) => (
            <path key={p.n} d={p.d} className={p.n === r.country.name ? s.hit : undefined} />
          ))}
        </g>
      </g>
    </>
  );
});

/** The whole country, for the reveal. */
function framing(r: Round): Camera {
  const [x0, y0, x1, y1] = r.country.box;
  const [x, y, w, h] = fitBox([[x0, y0], [x1, y1]], 1, 0.5, 30);
  return { cx: x + w / 2, cy: y + h / 2, w: Math.max(w, h) * 1.15 };
}

export function ZoomOutGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("zoom");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [shown, setShown] = useState(0);
  const answersRef = useRef<Answer[]>([]);
  const startedAt = useRef(0);
  const gameStart = useRef(0);
  const cam = useRef<Camera | null>(null);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const patchRef = useRef<SVGGElement>(null);
  const edgeRef = useRef<SVGGElement>(null);
  const patchEdgeRef = useRef<SVGGElement>(null);
  const kmRef = useRef<HTMLSpanElement>(null);
  const rulerRef = useRef<HTMLSpanElement>(null);
  const worthRef = useRef<HTMLElement>(null);
  const [stageRef, size] = useSize();
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  // New round: reset during render, so the old answer never flashes for a frame.
  if (shown !== index) {
    setShown(index);
    setPhase("zoom");
  }

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "zoom" || answersRef.current.length > index) return;
      const ms = Math.max(0, performance.now() - startedAt.current);
      const a = scoreAnswer(r, name, ms, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.correct) burst({ x: 50, y: 50, tone: a.multiplier >= 1.3 || a.early > 220 ? "great" : "good", sparks: 16, spread: 100 });
    },
    [phase, r, index, burst],
  );
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  }, [pick]);

  const draw = useCallback((c: Camera, opacity: number) => {
    cam.current = c;
    svgRef.current?.setAttribute("viewBox", viewBoxOf(c));
    if (patchRef.current) patchRef.current.style.opacity = opacity.toFixed(3);
    // Scale bar: about 70 px long, rounded to a tidy distance. The square viewBox is "slice"d,
    // so one map unit is max(width, height) / w pixels.
    const el = svgRef.current;
    if (el && kmRef.current && rulerRef.current) {
      const pxPerUnit = Math.max(el.clientWidth, el.clientHeight) / c.w;
      edgeRef.current?.setAttribute("transform", `translate(0 ${(EDGE_PX / pxPerUnit).toFixed(3)})`);
      patchEdgeRef.current?.setAttribute("transform", `translate(0 ${((EDGE_PX / pxPerUnit) * 100).toFixed(1)})`);
      const kpu = kmPerUnit(c);
      const km = niceKm((70 / pxPerUnit) * kpu);
      rulerRef.current.style.width = `${((km / kpu) * pxPerUnit).toFixed(1)}px`;
      kmRef.current.textContent = `${km.toLocaleString("en-US")} km`;
    }
  }, []);

  // The pull-back.
  useEffect(() => {
    if (phase !== "zoom") return;
    const t0 = performance.now();
    startedAt.current = t0;
    if (index === 0) gameStart.current = t0;
    let raf = 0;
    const step = (now: number) => {
      const ms = Math.max(0, now - t0);
      const c = cameraAt(r, ms);
      draw(c, patchOpacity(r, c.w));
      if (worthRef.current) worthRef.current.textContent = String(BASE + scoreAnswer(r, r.country.name, ms, 0).early);
      if (ms >= ROUND_MS) {
        pickRef.current(null);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    draw(cameraAt(r, 0), 1);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, r, index, draw]);

  // The reveal: glide to the whole country.
  useEffect(() => {
    if (phase !== "reveal") return;
    const from = cam.current ?? cameraAt(r, ZOOM_MS);
    const to = framing(r);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    const ms = reduce ? 1 : 900;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / ms);
      const e = 1 - (1 - t) ** 3;
      // Interpolate the width on a log scale so it feels like one smooth camera move.
      const w = Math.exp(Math.log(from.w) + (Math.log(to.w) - Math.log(from.w)) * e);
      const c = { cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, w };
      draw(c, patchOpacity(r, w));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, r, draw]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        perfect: all.every((a) => a.correct),
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "zoom" && n >= 1 && n <= r.options.length) pick(r.options[n - 1]!);
      if (phase === "reveal" && e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, (x) => x.correct);
  const name = r.country.name;

  return (
    <div className={m.game} data-testid="zoomout" data-phase={phase} data-answer={name} data-round={index}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !a ? (
            streak >= 2 ? <>{streak} in a row · name it <b className={s.early}>early</b></> : <>Name the <b className={s.purple}>purple</b> country</>
          ) : a.correct ? (
            <PointsLine points={a.points} parts={[`${BASE} right`, `${a.early} early`]} multiplier={a.multiplier} />
          ) : (
            <Miss>
              {a.picked ? "Not quite" : "Time's up"} · it&apos;s {labelOf(name)}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "zoom" ? { key: `t${index}`, ms: ROUND_MS, tone: "accent" } : null}
      />

      <div className={k.duo}>
        <div ref={stageRef} className={`${k.stage} ${m.board} ${s.stage}`} style={PAINT}>
          <svg ref={svgRef} className={m.map} viewBox={viewBoxOf(cameraAt(r, 0))} preserveAspectRatio="xMidYMid slice" aria-label="Map, zooming out" role="img">
            <rect x={-2000} y={-2000} width={5000} height={4600} className={s.sea} />
            <Land hit={name} edge={edgeRef} />
            <g ref={patchRef} key={`p${index}`}>
              <Patch r={r} edge={patchEdgeRef} />
            </g>
            {a && <Lifted key={`l${index}`} d={SHAPES.get(name) ?? ""} u={framing(r).w / (Math.max(size.w, size.h) || 400)} hue="violet" lift={7} />}
          </svg>
          <div className={s.light} aria-hidden />
          {phase === "zoom" && (
            <div className={s.finder} aria-hidden>
              {[0, 1, 2].map((n) => (
                <Frame key={n} n={n} />
              ))}
            </div>
          )}
          <span className={`${m.place} ${s.scale}`} data-at="bottom" aria-hidden>
            <span className={s.ruler} ref={rulerRef} />
            <span ref={kmRef} data-testid="zoomout-km" />
          </span>
          {phase === "zoom" && (
            <span className={s.worth} key={`w${index}`}>
              Worth <b ref={worthRef}>400</b>
            </span>
          )}
          {a && (
            <span className={m.verdict} data-tone={a.correct ? "good" : "bad"}>
              {a.correct ? "✓" : "✕"} {labelOf(name)}
            </span>
          )}
          <Bursts bursts={bursts} />
        </div>

        <div>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((o, n) => {
              const state = !a ? "idle" : o === name ? "answer" : o === a.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={state} data-name={o} onClick={() => pick(o)} disabled={phase !== "zoom"} style={{ animationDelay: `${120 + n * 45}ms` }}>
                  <span className={k.keycap}>{n + 1}</span>
                  <span className={s.optLabel}>{labelOf(o)}</span>
                  {state === "answer" && <span className={k.mark} aria-hidden>✓</span>}
                  {state === "picked" && <span className={k.mark} aria-hidden>✕</span>}
                </button>
              );
            })}
          </div>
          <div className={m.foot}>
            {phase === "reveal" ? (
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="zoomout-next">
                {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
              </button>
            ) : (
              <p className={k.hint}>One guess per country. The earlier you name it, the more it pays.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** One of the camera's frames, on its way in towards the middle: you are pulling back. */
function Frame({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ animationDelay: `${n * -1.6}s` }}>
      <path d="M2 14V2H14M86 2H98V14M98 86V98H86M14 98H2V86" />
    </svg>
  );
}
