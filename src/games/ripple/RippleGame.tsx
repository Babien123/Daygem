"use client";

import { type CSSProperties, memo, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Shades } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { createRng } from "@/platform/rng";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createRounds, type Mark, ROUND_MS, ROUNDS, rings, scoreMark, VIEW_H, VIEW_W, type Win } from "./logic";
import s from "./Ripple.module.css";

type Phase = "ask" | "reveal";

/** How much of the shore shows round the pond at the least, and how far out it is drawn. */
const SHORE = 6;
const OUT = 90;
const n1 = (v: number) => Math.round(v * 10) / 10;

/** The pond's edge: a round-cornered field that swells a little here and there, so everything that counts is water. */
const POND = (() => {
  const COUNT = 56;
  const [x0, y0, x1, y1, bend] = [-3.2, -3.2, VIEW_W + 3.2, VIEW_H + 3.2, 21];
  const [wide, tall, arc] = [x1 - x0 - bend * 2, y1 - y0 - bend * 2, (bend * Math.PI) / 2];
  const pts = Array.from({ length: COUNT }, (_, i): [number, number] => {
    const turn = (i / COUNT) * Math.PI * 2;
    const swell = Math.sin(turn * 3 + 1) * 0.8 + Math.sin(turn * 7) * 0.5;
    // Walk round it: a straight side, a corner, the next side.
    let left = (i / COUNT) * 2 * (wide + tall + arc * 2);
    for (const [cx, cy, side, from] of [[x0 + bend, y0 + bend, wide, -Math.PI / 2], [x1 - bend, y0 + bend, tall, 0], [x1 - bend, y1 - bend, wide, Math.PI / 2], [x0 + bend, y1 - bend, tall, Math.PI]] as const) {
      const [nx, ny] = [Math.cos(from), Math.sin(from)];
      if (left <= side) return [cx + nx * (bend + swell) - ny * left, cy + ny * (bend + swell) + nx * left];
      left -= side;
      if (left <= arc) {
        const a = from + left / bend;
        return [cx - ny * side + Math.cos(a) * (bend + swell), cy + nx * side + Math.sin(a) * (bend + swell)];
      }
      left -= arc;
    }
    return [x0 + bend, y0];
  });
  const at = (i: number) => pts[(i + COUNT) % COUNT]!;
  let d = `M${n1(at(0)[0])} ${n1(at(0)[1])}`;
  for (let i = 0; i < COUNT; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return `${d}Z`;
})();

/** Bushes, flowers, stones and tufts on the grass, always in the same places. */
const GREENERY = (() => {
  const rng = createRng("ripple:shore");
  const out: { kind: "bush" | "flower" | "stone" | "tuft"; x: number; y: number; size: number }[] = [];
  for (let gx = -OUT; gx < VIEW_W + OUT; gx += 13)
    for (let gy = -OUT; gy < VIEW_H + OUT; gy += 13) {
      const x = gx + rng.range(0, 11);
      const y = gy + rng.range(0, 11);
      const off = Math.max(-x, x - VIEW_W, -y, y - VIEW_H);
      if (off < 6.5) continue;
      const roll = rng.next();
      const kind = off > 12 && roll < 0.32 ? "bush" : roll < 0.58 ? "flower" : roll < 0.7 ? "stone" : "tuft";
      out.push({ kind, x: n1(x), y: n1(y), size: n1(rng.range(0.8, 1.25)) });
    }
  return out;
})();

/** Grass round the pond, a rim of sand, and the mist that lies over the water. It never changes. */
const Shore = memo(function Shore({ turn }: { turn: string | undefined }) {
  return (
    <g transform={turn}>
      <rect x={-OUT} y={-OUT} width={VIEW_W + OUT * 2} height={VIEW_H + OUT * 2} className={s.grass} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={n1(VIEW_W / 2 + Math.cos(i * 2.4) * (80 + (i % 3) * 14))} cy={n1(VIEW_H / 2 + Math.sin(i * 2.4) * (70 + (i % 4) * 9))} r={13 + (i % 4) * 4} className={s.meadow} />
      ))}
      {GREENERY.map(({ kind, x, y, size }) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${size})`} className={s[kind]}>
          {kind === "bush" ? (
            <>
              <path d="M-5 1 a3.6 3.6 0 0 1 3 -5 a3.8 3.8 0 0 1 6.4 1 a3.4 3.4 0 0 1 .4 6 a3.6 3.6 0 0 1 -5.6 1.6 a3.4 3.4 0 0 1 -4.2 -3.6Z" />
              <circle cx={-1.4} cy={-1.2} r={1.5} />
            </>
          ) : kind === "flower" ? (
            <>
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={n1(Math.cos(i * 1.2566) * 1.1)} cy={n1(Math.sin(i * 1.2566) * 1.1)} r={0.85} />
              ))}
              <circle r={0.7} className={s.heart} />
            </>
          ) : kind === "stone" ? (
            <>
              <ellipse rx={2.2} ry={1.6} />
              <ellipse cx={-0.5} cy={-0.4} rx={1.1} ry={0.6} className={s.shine} />
            </>
          ) : (
            <path d="M-1.4 1 L-1.8 -1.4 M0 1 V-2 M1.4 1 L1.9 -1.2" />
          )}
        </g>
      ))}
      <path d={POND} className={s.sand} />
      <path d={POND} className={s.mist} />
    </g>
  );
});

/** The outline of a clear patch. A strip across the pond runs on past both its shores. */
function Patch({ w, className }: { w: Win; className?: string }) {
  if (w.kind === "circle") return <circle cx={w.cx} cy={w.cy} r={w.r} className={className} />;
  const [ox, oy] = [w.w === VIEW_W ? 30 : 0, w.h === VIEW_H ? 30 : 0];
  return <rect x={w.x - ox} y={w.y - oy} width={w.w + ox * 2} height={w.h + oy * 2} rx={ox || oy ? 0 : Math.min(5, w.w / 3, w.h / 3)} className={className} />;
}

/** Where water lilies float: in the corners, where no clear patch reaches. */
const LILIES = [[1.5, 3, 4.6, 20], [8.4, -0.6, 2.9, 130], [VIEW_W - 1, VIEW_H - 2.4, 4.9, 215], [VIEW_W - 0.6, 5.6, 3, 300]] as const;

/** Water with the rings on it, as far as they have come. */
function Water({ x, y, t, fill }: { x: number; y: number; t: number; fill: string }) {
  return (
    <>
      <rect x={-20} y={-20} width={VIEW_W + 40} height={VIEW_H + 40} fill={fill} />
      {rings(t).map(({ r, age }, j) => (
        <g key={j} opacity={Math.max(0, 1 - age)}>
          {r > 3 && <circle cx={x} cy={y} r={r - 2.2} className={s.trough} />}
          <circle cx={x} cy={y} r={r} className={s.crest} />
        </g>
      ))}
    </>
  );
}

export function RippleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [t, setT] = useState(0);
  const [held, setHeld] = useState<[number, number] | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const pondRef = useRef<SVGGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const [boardRef, { w, h }] = useSize();
  // On a tall board the pond is turned on end, so it's as big as it can be. Distances stay the same.
  const turn = h > w ? "matrix(0 1 1 0 0 0)" : undefined;
  const viewBox = turn ? `${-SHORE} ${-SHORE} ${VIEW_H + SHORE * 2} ${VIEW_W + SHORE * 2}` : `${-SHORE} ${-SHORE} ${VIEW_W + SHORE * 2} ${VIEW_H + SHORE * 2}`;

  // Rings keep coming, in both phases. Time-based. The stone falls a moment after the round starts.
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    askedAt.current = start;
    sfx.whoosh();
    const loop = (now: number) => {
      setT(Math.max(0, now - start) / 1000 - 0.35);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [index]);

  const lock = useCallback(
    (at: [number, number] | null) => {
      if (phaseRef.current !== "ask") return;
      flow.record(scoreMark(r, at, performance.now() - askedAt.current, flow.streak()));
      phaseRef.current = "reveal";
      setPhase("reveal");
      dragging.current = null;
      if (at) sfx.place();
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current(null);
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (flow.advance()) {
      phaseRef.current = "ask";
      setPhase("ask");
      setHeld(null);
      setT(0);
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const pick = (e: ReactPointerEvent): [number, number] | null => {
    const p = svgPoint(pondRef.current, e.clientX, e.clientY);
    return p ? [Math.max(0, Math.min(VIEW_W, p.x)), Math.max(0, Math.min(VIEW_H, p.y))] : null;
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask" || e.button !== 0) return;
    const p = pick(e);
    if (!p) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    dragging.current = e.pointerId;
    setHeld(p);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId || phaseRef.current !== "ask") return;
    const p = pick(e);
    if (p) setHeld(p);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    lock(pick(e) ?? held);
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const mark = res ? res.at : held;
  // Two strips that cross make one clear patch: no edge inside it.
  const crossed = r.windows.filter((v) => v.kind === "rect" && (v.w === VIEW_W || v.h === VIEW_H)).length > 1;

  const prompt: ReactNode = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : (
    <span>
      Where did the <span className={ui.target}>stone</span> fall?
    </span>
  );

  return (
    <div className={ui.game} data-testid="ripple">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={ui.split}>
        <div ref={boardRef} className={`${k.stage} ${ui.board} ${ui.cool}`} data-tier={res?.tier} data-testid="ripple-stage" data-phase={phase} data-x={r.x} data-y={r.y}>
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg viewBox={viewBox} className={ui.svg} aria-hidden>
            <Shore turn={turn} />
          </svg>
          <span className={s.puffs} data-clear={res ? "" : undefined} aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((j) => (
              <span key={j} />
            ))}
          </span>
          <svg viewBox={viewBox} className={ui.svg} data-press={!res || undefined} key={index} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <Shades id={gid} hues={["gold", "ruby"]} />
            <defs>
              <radialGradient id={`${gid}-water`} gradientUnits="userSpaceOnUse" cx={VIEW_W / 2} cy={VIEW_H / 2} r={82}>
                <stop offset="0" stopColor="#12a5dc" />
                <stop offset="0.55" stopColor="#0a83cd" />
                <stop offset="1" stopColor="#1360b8" />
              </radialGradient>
              <clipPath id={`${gid}-pond`}>
                <path d={POND} />
              </clipPath>
              <clipPath id={`${gid}-clear`}>
                {r.windows.map((v, j) => (
                  <Patch key={j} w={v} />
                ))}
              </clipPath>
            </defs>
            <g ref={pondRef} transform={turn} data-testid="ripple-board">
              {/* Something to measure from in every corner, whatever is drawn. */}
              <rect width={VIEW_W} height={VIEW_H} fill="none" />
              <g clipPath={`url(#${gid}-pond)`}>
                {res && (
                  <g className={s.lift}>
                    <Water x={r.x} y={r.y} t={t} fill={`url(#${gid}-water)`} />
                  </g>
                )}
                <g className={s.patches}>
                  <g className={s.rims} data-clear={res ? "" : undefined}>
                    {r.windows.map((v, j) => (
                      <Patch key={j} w={v} className={s.rim} />
                    ))}
                  </g>
                  <g clipPath={`url(#${gid}-clear)`}>
                    <Water x={r.x} y={r.y} t={t} fill={`url(#${gid}-water)`} />
                    {!crossed && r.windows.map((v, j) => <Patch key={j} w={v} className={s.lip} />)}
                  </g>
                </g>
              </g>
              {LILIES.map(([x, y, size, deg], j) => (
                <g key={j} transform={`translate(${x} ${y}) rotate(${deg}) scale(${size})`}>
                  <g className={s.lily}>
                    <path d="M0 0 L.94 -.34 A1 1 0 1 0 .94 .34Z" />
                    {size > 4 && [0, 1, 2, 3, 4].map((i) => <ellipse key={i} rx={0.2} ry={0.36} transform={`translate(-.3 .1) rotate(${i * 72}) translate(0 -.24)`} />)}
                  </g>
                </g>
              ))}
              {res?.at && (
                <g className={s.gap} data-tier={res.tier}>
                  <line x1={res.at[0]} y1={res.at[1]} x2={r.x} y2={r.y} />
                  <line x1={res.at[0]} y1={res.at[1]} x2={r.x} y2={r.y} />
                </g>
              )}
              {res && (
                <g transform={`translate(${r.x} ${r.y})`}>
                  <circle r={7} className={s.splash} />
                  {Array.from({ length: 8 }, (_, j) => (
                    <circle key={j} r={j % 2 ? 0.9 : 1.3} className={s.drop} style={{ "--fly-x": `${n1(Math.cos(j * 0.785) * (j % 2 ? 9 : 12))}px`, "--fly-y": `${n1(Math.sin(j * 0.785) * (j % 2 ? 9 : 12))}px` } as CSSProperties} />
                  ))}
                  <g className={s.stone}>
                    <circle r={4} fill="#fff" />
                    <Ball id={gid} hue="gold" r={3.2} />
                  </g>
                </g>
              )}
              {mark && (
                <g transform={`translate(${mark[0]} ${mark[1]})`} className={s.mark} data-held={res ? undefined : ""}>
                  {!res &&
                    [s.casing, s.aim].map((className) => (
                      <g key={className} className={className}>
                        <circle r={6} />
                        <path d="M0 -9 V-16 M0 9 V16 M-9 0 H-16 M9 0 H16" />
                      </g>
                    ))}
                  <circle r={3} fill="#fff" />
                  <Ball id={gid} hue="ruby" r={2.3} />
                </g>
              )}
            </g>
          </svg>
          {!res && index === 0 && <span className={`${ui.note} ${s.note}`}>Rings spread out from the stone</span>}
        </div>
        <Aside
          goal={
            <>
              <b data-words>Where did the stone fall?</b>
              Its rings pass the clear patches
            </>
          }
          hint="Press, slide to adjust, let go to mark the spot."
          result={res ? { tier: res.tier, detail: res.at === null ? "no mark" : res.off < 0.5 ? "dead on" : `${res.off.toFixed(1)} m off` } : null}
          next={res ? { text: index + 1 < ROUNDS ? "Next stone" : "See results", onClick: next, testId: "ripple-next" } : null}
        />
      </div>
    </div>
  );
}
