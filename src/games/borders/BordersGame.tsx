"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ATLAS_BY_NAME, type AtlasCountry, fitBox, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { useAnimatedViewBox } from "@/games/kit/useViewBox";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, MAX_MISSES, type Round, ROUND_MS, ROUNDS, scoreRound } from "./logic";
import s from "./Borders.module.css";

type Phase = "find" | "reveal";
/** Matches the stage: wider on desktop, square on phones. */
const MAX_ZOOM = 4;
const aspectNow = () => (typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches ? 1 : 1.3);

/** Camera for a round: the country plus the near side of every neighbour. */
function viewFor(r: Round, aspect: number): [number, number, number, number] {
  const [x0, y0, x1, y1] = r.country.box;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const size = Math.max(x1 - x0, y1 - y0);
  const reach = size * 0.45;
  const pts: [number, number][] = [[x0, y0], [x1, y1], [cx - size, cy - size * 0.75], [cx + size, cy + size * 0.75]];
  for (const n of [...r.neighbours, ...r.given]) {
    const [a, b, c, d] = n.box;
    const px = Math.min(Math.max(cx, a), c);
    const py = Math.min(Math.max(cy, b), d);
    const len = Math.hypot(px - cx, py - cy) || 1;
    // A little past the near edge of each neighbour, so there's some of it to tap.
    pts.push([Math.min(Math.max(px + ((px - cx) / len) * reach, a), c), Math.min(Math.max(py + ((py - cy) / len) * reach, b), d)]);
  }
  return fitBox(pts, aspect, 0.04, 26);
}

/** Where to put a name: the country's centre, kept inside the view. */
function labelAt(c: AtlasCountry, vb: [number, number, number, number]): [number, number] {
  const [x, y] = toMap(c.c);
  const inset = vb[2] * 0.1;
  return [Math.min(Math.max(x, vb[0] + inset), vb[0] + vb[2] - inset), Math.min(Math.max(y, vb[1] + vb[3] * 0.16), vb[1] + vb[3] * 0.94)];
}

export function BordersGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("find");
  const [found, setFound] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const r = rounds[index]!;
  const [aspect, setAspect] = useState(1.3);
  useEffect(() => setAspect(aspectNow()), []);
  const target = useMemo(() => viewFor(r, aspect), [r, aspect]);
  const base = useAnimatedViewBox(target);
  // The player's own zoom on top of the round's camera: k = scale, (fx, fy) = focus as a fraction of the base view.
  const [zoom, setZoom] = useState({ k: 1, fx: 0.5, fy: 0.5 });
  const vb = useMemo((): [number, number, number, number] => {
    const w = base[2] / zoom.k;
    const h = base[3] / zoom.k;
    const cx = Math.min(Math.max(base[0] + zoom.fx * base[2], base[0] + w / 2), base[0] + base[2] - w / 2);
    const cy = Math.min(Math.max(base[1] + zoom.fy * base[3], base[1] + h / 2), base[1] + base[3] - h / 2);
    return [cx - w / 2, cy - h / 2, w, h];
  }, [base, zoom]);
  const zoomBy = useCallback((f: number, fx?: number, fy?: number) => {
    setZoom((z) => {
      const k = Math.min(MAX_ZOOM, Math.max(1, z.k * f));
      // Keep the point under the finger (or the middle) where it is.
      const ax = fx ?? 0.5;
      const ay = fy ?? 0.5;
      const viewX = z.fx - 0.5 / z.k + ax / z.k;
      const viewY = z.fy - 0.5 / z.k + ay / z.k;
      const nfx = viewX + (0.5 - ax) / k;
      const nfy = viewY + (0.5 - ay) / k;
      const clamp = (v: number) => Math.min(1 - 0.5 / k, Math.max(0.5 / k, v));
      return k === 1 ? { k: 1, fx: 0.5, fy: 0.5 } : { k, fx: clamp(nfx), fy: clamp(nfy) };
    });
  }, []);
  const need = useMemo(() => new Set(r.neighbours.map((n) => n.name)), [r]);
  const given = useMemo(() => new Set(r.given.map((n) => n.name)), [r]);

  const end = useCallback(
    (f: string[], w: string[]) => {
      const a = scoreRound(r, f.length, w.length, performance.now() - askedAt.current, streakOf(answersRef.current, (x) => x.cleared));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      // Zoom back out, so every neighbour that was missed is in view.
      setZoom({ k: 1, fx: 0.5, fy: 0.5 });
      setPhase("reveal");
    },
    [r],
  );

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    askedAt.current = performance.now();
    setFound([]);
    setZoom({ k: 1, fx: 0.5, fy: 0.5 });
    setWrong([]);
    setPhase("find");
  }, [index]);

  useEffect(() => {
    if (phase !== "find") return;
    const id = window.setTimeout(() => end(found, wrong), ROUND_MS - (performance.now() - askedAt.current));
    return () => window.clearTimeout(id);
  }, [phase, end, found, wrong]);

  const tapCountry = useCallback(
    (name: string) => {
      if (phase !== "find" || name === r.country.name || given.has(name) || found.includes(name) || wrong.includes(name)) return;
      if (need.has(name)) {
        const f = [...found, name];
        setFound(f);
        sfx.correct(Math.min(4, f.length));
        if (f.length === need.size) window.setTimeout(() => end(f, wrong), 350);
      } else {
        const w = [...wrong, name];
        setWrong(w);
        sfx.wrong();
        if (w.length >= MAX_MISSES) window.setTimeout(() => end(found, w), 350);
      }
    },
    [phase, r, given, found, wrong, need, end],
  );

  /** Exact hit first; on a miss (sea, the lit country, a sliver) look around the finger. */
  const hitAt = (clientX: number, clientY: number, touch: boolean) => {
    if (phase !== "find") return;
    const at = (x: number, y: number) => (document.elementFromPoint(x, y) as Element | null)?.getAttribute?.("data-name") ?? null;
    const usable = (n: string | null) => n && n !== r.country.name && !given.has(n) && !found.includes(n) && !wrong.includes(n);
    const exact = at(clientX, clientY);
    if (usable(exact)) return tapCountry(exact!);
    const votes = new Map<string, number>();
    const rad = touch ? 16 : 9;
    for (let k = 0; k < 12; k++) {
      const n = at(clientX + Math.cos((k / 12) * Math.PI * 2) * rad, clientY + Math.sin((k / 12) * Math.PI * 2) * rad);
      if (usable(n) && need.has(n!)) votes.set(n!, (votes.get(n!) ?? 0) + 1);
    }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (best) tapCountry(best[0]);
  };

  /*
   * Gestures: a tap names a country (on release, so a drag never counts as a tap),
   * one finger drags the map when zoomed in, two fingers pinch, the wheel zooms.
   */
  const pointers = useRef(new Map<number, { x: number; y: number; x0: number; y0: number }>());
  const pinch = useRef<{ d: number } | null>(null);
  const moved = useRef(false);
  const frac = (x: number, y: number) => {
    const b = svgRef.current!.getBoundingClientRect();
    return [(x - b.left) / b.width, (y - b.top) / b.height] as const;
  };
  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (pointers.current.size === 1) moved.current = false;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
      moved.current = true;
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) moved.current = true;
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const [fx, fy] = frac((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
      if (pinch.current.d > 0) zoomBy(d / pinch.current.d, fx, fy);
      pinch.current.d = d;
    } else if (pointers.current.size === 1 && moved.current) {
      const box = svgRef.current!.getBoundingClientRect();
      setZoom((z) => {
        if (z.k === 1) return z;
        const clamp = (v: number) => Math.min(1 - 0.5 / z.k, Math.max(0.5 / z.k, v));
        return { k: z.k, fx: clamp(z.fx - dx / box.width / z.k), fy: clamp(z.fy - dy / box.height / z.k) };
      });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const had = pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (had && pointers.current.size === 0 && !moved.current) hitAt(e.clientX, e.clientY, e.pointerType === "touch");
  };
  const onPointerCancel = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    pinch.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    const [fx, fy] = frac(e.clientX, e.clientY);
    zoomBy(e.deltaY < 0 ? 1.25 : 0.8, fx, fy);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const stateOf = (name: string) => {
    if (name === r.country.name) return "target";
    if (found.includes(name)) return "found";
    if (given.has(name)) return "given";
    if (wrong.includes(name)) return "wrong";
    if (phase === "reveal" && need.has(name)) return "missed";
    return "idle";
  };
  const labelled: { c: AtlasCountry; tone: string }[] = [
    ...r.given.map((c) => ({ c, tone: "given" })),
    ...found.map((n) => ({ c: ATLAS_BY_NAME.get(n)!, tone: "found" })),
    ...(phase === "reveal" ? r.neighbours.filter((n) => !found.includes(n.name)).map((c) => ({ c, tone: "missed" })) : []),
    ...wrong.map((n) => ({ c: ATLAS_BY_NAME.get(n)!, tone: "wrong" })),
  ];
  const fontSize = vb[2] / 34;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "find" ? (
            <>Tap every neighbour of <b>{r.country.label}</b></>
          ) : a && a.points > 0 ? (
            <PointsLine points={a.points} parts={[`${a.found} × 60 found`, ...(a.cleared ? ["120 clear", `${a.speed} speed`] : [])]} multiplier={a.multiplier} silent={!a.cleared} />
          ) : (
            <span className={s.bad}><MissSound />No neighbours found</span>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "find" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={s.stage} data-phase={phase} data-cleared={a ? a.cleared : undefined}>
        <svg
          ref={svgRef}
          viewBox={vb.join(" ")}
          className={s.map}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onWheel={onWheel}
          data-zoomed={zoom.k > 1 || undefined}
          role="img"
          aria-label={`Map around ${r.country.label}`}
          data-testid="borders-map"
        >
          {WORLD.countries.map((c) => (
            <path key={c.name} d={c.d} data-name={c.name} data-state={stateOf(c.name)} vectorEffect="non-scaling-stroke" />
          ))}
          {labelled.map(({ c, tone }) => {
            const [x, y] = labelAt(c, vb);
            return (
              <text key={c.name} x={x} y={y} className={s.label} data-tone={tone} style={{ fontSize, strokeWidth: fontSize * 0.22 }} textAnchor="middle" dominantBaseline="middle">
                {c.label}
              </text>
            );
          })}
        </svg>
        <div className={s.zoom}>
          <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.6)} disabled={zoom.k >= MAX_ZOOM}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)} disabled={zoom.k <= 1}>−</button>
        </div>
        <div className={s.counter} data-testid="borders-count">
          <span className="num">{found.length}</span>
          <span className={s.of}> / {need.size}</span>
          <span className={s.lives} role="img" aria-label={`${MAX_MISSES - wrong.length} wrong taps left`}>
            {Array.from({ length: MAX_MISSES }, (_, k) => (
              <i key={k} data-used={k < wrong.length || undefined} />
            ))}
          </span>
        </div>
      </div>

      <div className={s.footer}>
        <span className={s.hint}>
          {phase === "find"
            ? r.given.length
              ? `${r.given.map((g) => g.label).join(", ")} is too small to tap, so it's named for you.`
              : "Land borders only. Pinch or use + to zoom in on small countries."
            : a?.cleared
              ? a.misses === 0
                ? "Every neighbour, no wrong taps."
                : `All found, with ${a.misses} wrong tap${a.misses > 1 ? "s" : ""}.`
              : `Missed: ${r.neighbours.filter((n) => !found.includes(n.name)).map((n) => n.label).join(", ")}`}
        </span>
        {phase === "reveal" && (
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
