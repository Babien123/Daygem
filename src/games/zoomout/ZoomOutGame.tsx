"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fitBox, kmBetween, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import wm from "@/games/kit/WorldMap.module.css";
import { mapProjection } from "@/games/pinpoint/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, type Camera, cameraAt, createRounds, labelOf, niceKm, patchOpacity, ROUND_MS, ROUNDS, type Round, scoreAnswer, ZOOM_MS } from "./logic";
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

const Land = memo(function Land({ hit }: { hit: string }) {
  return (
    <g className={wm.land}>
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} data-hit={c.name === hit || undefined} />
      ))}
    </g>
  );
});

const Patch = memo(function Patch({ r }: { r: Round }) {
  const { x, y, side } = r.spot;
  return (
    <>
      <rect x={x - side / 2} y={y - side / 2} width={side} height={side} className={s.sea} />
      <g className={wm.land} transform="scale(0.01)">
        {r.spot.land.map((p) => (
          <path key={p.n} d={p.d} data-hit={p.n === r.country.name || undefined} />
        ))}
      </g>
    </>
  );
});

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
  const kmRef = useRef<HTMLSpanElement>(null);
  const rulerRef = useRef<HTMLSpanElement>(null);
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
    const [x0, y0, x1, y1] = r.country.box;
    const fb = fitBox([[x0, y0], [x1, y1]], 1, 0.5, 30);
    const to: Camera = { cx: fb[0] + fb[2] / 2, cy: fb[1] + fb[3] / 2, w: Math.max(fb[2], fb[3]) * 1.15 };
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

  return (
    <div className={s.game} data-testid="zoomout" data-phase={phase} data-answer={r.country.name} data-round={index}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "zoom" ? (
            streak >= 2 ? <span className={s.combo}>{streak} in a row · name it early</span> : "Name the purple country"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["60 right", `${a.early} early`]} multiplier={a.multiplier} />
          ) : (
            <span className={s.bad}>
              <MissSound />
              {a?.picked ? "Not quite" : "Time's up"} · it's {labelOf(r.country.name)}
            </span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "zoom" ? { key: `t${index}`, ms: ROUND_MS, tone: "accent" } : null}
      />

      <div className={`${k.stage} ${s.stage}`} data-correct={a ? a.correct : undefined}>
        <svg ref={svgRef} className={s.map} viewBox={viewBoxOf(cameraAt(r, 0))} preserveAspectRatio="xMidYMid slice" aria-label="Map, zooming out" role="img">
          <rect x={-2000} y={-2000} width={5000} height={4600} className={s.sea} />
          <Land hit={r.country.name} />
          <g ref={patchRef} key={`p${index}`}>
            <Patch r={r} />
          </g>
        </svg>
        <div className={s.vignette} aria-hidden />
        <span className={s.across} aria-hidden>
          <span className={s.ruler} ref={rulerRef} />
          <span ref={kmRef} data-testid="zoomout-km" />
        </span>
        {phase === "reveal" && (
          <span className={s.nameTag} data-correct={a?.correct || undefined}>
            <span className={s.nameMark} aria-hidden>{a?.correct ? "✓" : "✕"}</span>
            {labelOf(r.country.name)}
          </span>
        )}
        <Bursts bursts={bursts} />
      </div>

      <div className={s.options} key={`o${index}`}>
        {r.options.map((o, n) => {
          const state = phase === "zoom" ? "idle" : o === r.country.name ? "answer" : o === a?.picked ? "picked" : "dim";
          return (
            <button
              key={o}
              type="button"
              className={`${k.option} ${s.opt}`}
              data-state={state}
              data-name={o}
              onClick={() => pick(o)}
              disabled={phase !== "zoom"}
              style={{ animationDelay: `${120 + n * 45}ms` }}
            >
              <span className={k.keycap}>{n + 1}</span>
              <span className={s.optLabel}>{labelOf(o)}</span>
              {state === "answer" && <span className={k.mark} aria-hidden>✓</span>}
              {state === "picked" && <span className={k.mark} aria-hidden>✕</span>}
            </button>
          );
        })}
      </div>
      <div className={s.footer} data-phase={phase}>
        <span className={s.hint}>{phase === "zoom" ? "One guess per country. The earlier you name it, the more it pays." : a?.picked ? `Answered ${(a.ms / 1000).toFixed(1)} s into the zoom` : "The camera made it all the way out"}</span>
        {phase === "reveal" && (
          <button type="button" className={`${k.next} ${s.next}`} onClick={next} ref={focusNoScroll} data-testid="zoomout-next">
            {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </div>
  );
}
