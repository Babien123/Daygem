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
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { AIM_MS, createRounds, G, groundAt, type Mark, posAt, READY_MS, type Round, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Lob.module.css";

/** ready: ball on the tower · fly: visible flight · aim: ball gone, tap the ground · reveal: it lands */
type Phase = "ready" | "fly" | "aim" | "reveal";

const TRAIL_STEP = 0.07;
/** The scenery runs this far out on both sides, for boards that are wider than the field. */
const OUT = 170;

/** How a round lies on a board of w by h pixels. The drawing is always 160 wide, one unit per metre along the ground. */
function layout(r: Round, w: number, h: number) {
  // The lowest ground and the highest point of the throw: what has to fit.
  const low = r.groundY + 80 * Math.abs(r.slope);
  const high = r.y0 - (r.vy * r.vy) / (2 * G);
  const height = Math.max(VIEW_H, low - high + 26, w ? (VIEW_W * h) / w : 0);
  // Small things are drawn bigger on a phone.
  const u = Math.min(1.5, Math.max(1, height / 120));
  // The throw is as high as the board has room for. A stretched parabola is still one, and only the metres along the ground count.
  const lift = Math.min(r.slope ? 1.9 : 2.8, Math.max(1, (height - 24 * u) / (low - high)));
  const m = r.slope * lift * (r.flip ? -1 : 1);
  return {
    height,
    X: (x: number) => (r.flip ? VIEW_W - x : x),
    Y: (y: number) => height - 11 * u - (low - y) * lift,
    /** the slope as it's drawn, and in degrees */
    m,
    tilt: (Math.atan(m) * 180) / Math.PI,
    u,
  };
}
type Layout = ReturnType<typeof layout>;

/** The evening behind the throw: sky, a low sun and two rows of hills. */
const Evening = memo(function Evening({ id, r, l }: { id: string; r: Round; l: Layout }) {
  const horizon = l.Y(r.groundY) - 6;
  const hills = (top: number, wave: number, phase: number) => {
    let d = `M${-OUT} ${l.height + 4}`;
    for (let x = -OUT; x <= VIEW_W + OUT; x += 10) d += ` L${x} ${(horizon - top - Math.sin(x / 27 + phase) * wave - Math.sin(x / 11 + phase * 2) * wave * 0.22).toFixed(1)}`;
    return `${d} L${VIEW_W + OUT} ${l.height + 4}Z`;
  };
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${l.height}`} preserveAspectRatio="xMidYMax meet" className={ui.svg} aria-hidden>
      <defs>
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={horizon - 130} y2={horizon}>
          <stop offset="0" stopColor="#7a3af0" stopOpacity="0" />
          <stop offset="0.42" stopColor="#a237dc" stopOpacity="0.85" />
          <stop offset="0.72" stopColor="#ef4a94" />
          <stop offset="1" stopColor="#ff8a4a" />
        </linearGradient>
      </defs>
      <rect x={-OUT} y={-4} width={VIEW_W + OUT * 2} height={l.height + 8} fill={`url(#${id}-sky)`} />
      <g transform={`translate(${VIEW_W * 0.62} ${horizon - 12})`}>
        <circle r={33} className={s.halo} />
        <circle r={25} className={s.halo} />
        <circle r={17} className={s.sun} />
      </g>
      <path d={hills(15, 7, 0.6)} className={s.far} />
      <path d={hills(5, 5, 2.4)} className={s.near} />
    </svg>
  );
});

/** What stands on the ground, and the ground itself with a number every 20 metres. */
const Land = memo(function Land({ id, r, l }: { id: string; r: Round; l: Layout }) {
  const { X, Y, u, m } = l;
  const ground = (vx: number) => Y(groundAt(r, 80)) + m * (vx - 80);
  const edge = `M${-OUT} ${ground(-OUT)} L${VIEW_W + OUT} ${ground(VIEW_W + OUT)}`;
  // Layers of earth under the surface, each a little deeper in colour.
  const layer = (deep: number, phase: number) => {
    let d = "";
    for (let vx = -OUT; vx <= VIEW_W + OUT; vx += 12) d += `${d ? "L" : "M"}${vx} ${(ground(vx) + deep + Math.sin(vx / 19 + phase) * 1.8 * u).toFixed(1)} `;
    return `${d}V${l.height + OUT} H${-OUT}Z`;
  };
  const x = X(r.x0);
  const top = Y(r.y0) + 5.4;
  const foot = ground(x) + 5;
  const windows: number[] = [];
  for (let y = top + 7; y < ground(x) - 7; y += 13) windows.push(y);
  const ticks: number[] = [];
  for (let d = 20; r.x0 + d < VIEW_W - 7 * u; d += 20) ticks.push(d);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.35" stopColor="#7c4ae0" stopOpacity="0" />
          <stop offset="1" stopColor="#6a34cf" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <g>
        {[s.wall, undefined].map((className, i) => (
          <path
            key={i}
            d={`M${x - 5} ${foot} V${top + 3} H${x - 7} V${top - 2.4} h3.2 v2.4 h7.6 v-2.4 h3.2 V${top + 3} H${x + 5} V${foot}Z`}
            className={className}
            fill={className ? undefined : `url(#${id}-wall)`}
          />
        ))}
        <path d={`M${x - 5} ${top + 3.2} H${x + 5}`} className={s.seam} />
        {windows.map((y) => (
          <path key={y} d={`M${x - 1.7} ${y + 5} v-3 a1.7 1.7 0 0 1 3.4 0 v3Z`} className={s.window} />
        ))}
      </g>
      <path d={`${edge} V${l.height + OUT} H${-OUT}Z`} className={s.ground} />
      {[11, 25, 43].map((deep, i) => (
        <path key={deep} d={layer(deep * u, i * 2)} className={s.earth} data-deep={i} />
      ))}
      <path d={edge} className={s.edge} strokeWidth={2 * u} />
      {ticks.map((d) => {
        const tx = X(r.x0 + d);
        return (
          <g key={d} className={s.tick}>
            <line x1={tx} x2={tx} y1={ground(tx) + 1.4 * u} y2={ground(tx) + 3.4 * u} strokeWidth={0.7 * u} />
            <text x={tx} y={ground(tx) + 7.6 * u} textAnchor="middle" fontSize={4.3 * u}>
              {d}
            </text>
          </g>
        );
      })}
    </>
  );
});

export function LobGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index, marksRef } = flow;
  const [phase, setPhase] = useState<Phase>("ready");
  const [t, setT] = useState(0);
  const [landed, setLanded] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const aimAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const gid = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const tVis = r.flight * r.shown;
  const [boardRef, { w, h }] = useSize();
  const l = useMemo(() => layout(r, w, h), [r, w, h]);
  const { X, Y, u } = l;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  // The throw (ready -> fly -> aim) and the landing (reveal), time-based.
  // One animation runs through ready and fly (so the switch to "fly" doesn't restart it), another for the landing.
  const anim = phase === "ready" || phase === "fly" ? "throw" : phase === "reveal" ? "land" : null;
  useEffect(() => {
    if (anim === null) return;
    let raf = 0;
    const startAt = performance.now();
    const loop = (now: number) => {
      const el = Math.max(0, now - startAt) / 1000;
      if (phaseRef.current === "ready") {
        if (el * 1000 >= READY_MS) {
          go("fly");
          sfx.whoosh();
        }
      } else if (phaseRef.current === "fly") {
        const ft = el - READY_MS / 1000;
        if (ft >= tVis) {
          setT(tVis);
          aimAt.current = now;
          go("aim");
          return;
        }
        setT(Math.max(0, ft));
      } else if (phaseRef.current === "reveal") {
        // Speed up the rest of the flight a little so the answer doesn't drag.
        const ft = tVis + el * 1.25;
        if (ft >= r.flight) {
          setT(r.flight);
          setLanded(true);
          // A thud turns the light behind the game red, so only a throw you misjudged lands with one.
          if (marksRef.current.at(-1)?.tier === "miss") sfx.thud();
          else sfx.place();
          return;
        }
        setT(ft);
      } else return;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anim, index, marksRef, tVis, r.flight]);

  const lock = useCallback(
    (at: number | null) => {
      if (phaseRef.current !== "aim") return;
      flow.record(scoreMark(r, at, performance.now() - aimAt.current, flow.streak()));
      dragging.current = null;
      setHover(null);
      if (at !== null) sfx.place();
      go("reveal");
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "aim") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current(null);
    }, AIM_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (flow.advance()) {
      setLanded(false);
      setHeld(null);
      setT(0);
      go("ready");
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal" && landed) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, landed]);

  /** Board x (unflipped) under the pointer. */
  const pick = (e: ReactPointerEvent) => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return null;
    const vx = Math.max(2, Math.min(VIEW_W - 2, p.x));
    return r.flip ? VIEW_W - vx : vx;
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "aim" || e.button !== 0) return;
    const x = pick(e);
    if (x === null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    dragging.current = e.pointerId;
    setHeld(x);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "aim") return;
    const x = pick(e);
    if (x === null) return;
    if (dragging.current === e.pointerId) setHeld(x);
    else if (e.pointerType === "mouse") setHover(x);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    lock(pick(e) ?? held);
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const ballR = 3 * Math.sqrt(u);
  const at = (t: number): [number, number] => {
    const [x, y] = posAt(r, t);
    return [X(x), Y(y)];
  };
  const [bx, by] = at(t);
  const [goneX, goneY] = at(tVis);
  const isGone = phase === "aim" || phase === "reveal";
  /** A dot every so often along the flight. None under the ring where the ball vanished. */
  const dots = (from: number, to: number) => {
    const out: [number, number][] = [];
    for (let j = from; j < to; j += TRAIL_STEP) {
      const [x, y] = at(j);
      if (!isGone || Math.hypot(x - goneX, y - goneY) > ballR + u) out.push([x, y]);
    }
    return out;
  };
  const seen = dots(TRAIL_STEP, Math.min(t, tVis));
  const hidden = phase === "reveal" ? dots(Math.ceil(tVis / TRAIL_STEP) * TRAIL_STEP, t) : [];
  const mark = res ? res.at : (held ?? hover);
  const ghost = !res && held === null && hover !== null;
  const surface = (x: number) => Y(groundAt(r, x));
  const [landX, landY] = [X(r.landX), Y(r.landY)];
  const windDir = r.ax === 0 ? 0 : (r.ax > 0) !== r.flip ? 1 : -1;
  const windLevel = Math.abs(r.ax) > 24 ? 3 : Math.abs(r.ax) > 18 ? 2 : 1;

  let prompt: ReactNode;
  if (res && landed)
    prompt =
      res.points > 0 ? (
        <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
      ) : (
        <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
      );
  else if (res) prompt = <span>And down it comes…</span>;
  else if (phase === "aim")
    prompt = (
      <span>
        Tap where it <span className={ui.target}>lands</span>
      </span>
    );
  else prompt = <span>Watch the throw…</span>;

  const detail = !res ? "" : res.at === null ? "no mark" : Math.abs(res.signed) < 0.5 ? "dead on" : `${Math.abs(res.signed).toFixed(0)} m ${res.signed < 0 ? "short" : "long"}`;

  return (
    <div className={ui.game} data-testid="lob">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "aim" ? { key: `t${index}`, ms: AIM_MS } : null} />
      <div className={ui.split}>
        <div
          ref={boardRef}
          className={`${k.stage} ${ui.board}`}
          data-tier={res && landed ? res.tier : undefined}
          data-testid="lob-stage"
          data-phase={phase}
          data-land={landX}
          data-landed={landed ? "" : undefined}
        >
          <Evening id={gid} r={r} l={l} />
          {[0, 1, 2].map((j) => (
            <span key={j} className={s.cloud} aria-hidden>
              <svg viewBox="0 0 120 46">
                <path d="M22 44 a17 17 0 0 1 1 -34 a25 25 0 0 1 45 -2 a19 19 0 0 1 27 13 a12 12 0 0 1 4 23Z" />
              </svg>
            </span>
          ))}
          {windDir !== 0 && <Wind key={`wind${index}`} dir={windDir} level={windLevel} />}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${l.height}`}
            preserveAspectRatio="xMidYMax meet"
            className={ui.svg}
            key={index}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={() => setHover(null)}
            data-testid="lob-board"
            data-press={phase === "aim" || undefined}
          >
            <Shades id={gid} hues={["gold"]} />
            <clipPath id={`${gid}-air`}>
              <path d={`M${-OUT} ${landY + l.m * (-OUT - landX)} L${VIEW_W + OUT} ${landY + l.m * (VIEW_W + OUT - landX)} V-300 H${-OUT}Z`} />
            </clipPath>
            <Land id={gid} r={r} l={l} />
            {/* The pad it's thrown from: pressed down first, then it springs up. */}
            <rect x={X(r.x0) - 3.6} y={Y(r.y0) + ballR} width={7.2} height={2.2} rx={1.1} className={s.pad} data-phase={phase} />
            {phase === "aim" && <path d={`M${-OUT} ${surface(80) + l.m * (-OUT - 80)} L${VIEW_W + OUT} ${surface(80) + l.m * (VIEW_W + OUT - 80)}`} className={s.askLine} />}
            {seen.map(([x, y], j) => (
              <circle key={j} cx={x} cy={y} r={u} className={s.dot} />
            ))}
            {hidden.map(([x, y], j) => (
              <circle key={j} cx={x} cy={y} r={u} className={s.dot} data-hidden="" />
            ))}
            {isGone && (
              <g transform={`translate(${goneX} ${goneY})`}>
                <g className={s.gone} data-dim={res ? "" : undefined}>
                  <circle r={ballR + 0.3} />
                  <text textAnchor="middle" y={ballR * 0.56} fontSize={ballR * 1.6}>
                    ?
                  </text>
                </g>
                <circle r={ballR * 2.6} className={s.poof} />
              </g>
            )}
            {landed && res && res.at !== null && (
              <g className={s.gap} data-tier={res.tier}>
                {[3.4, 1.9].map((width) => (
                  <line key={width} x1={X(res.at!)} x2={landX} y1={surface(res.at!) + 2.4 * u} y2={landY + 2.4 * u} strokeWidth={width * u} />
                ))}
              </g>
            )}
            {phase !== "aim" && (
              <g clipPath={`url(#${gid}-air)`}>
                <g transform={`translate(${bx} ${by})`}>
                  <g className={s.ball} data-phase={landed ? "landed" : phase}>
                    <circle r={ballR + 1.1} className={s.ballEdge} />
                    <circle r={ballR + 0.6} fill="#fff" />
                    <Ball id={gid} hue="gold" r={ballR} />
                  </g>
                </g>
              </g>
            )}
            {landed && (
              <g transform={`translate(${landX} ${landY}) rotate(${l.tilt}) scale(${u})`} className={s.landing} data-tier={res?.tier}>
                <path d="M-9.4 .3 C-7.6 -.6 -6.4 -3.4 -4.6 -3.2 C-3.8 -1.6 -3 -.4 -2 .3Z M9.4 .3 C7.6 -.6 6.4 -3.4 4.6 -3.2 C3.8 -1.6 3 -.4 2 .3Z" />
                <ellipse rx={11} ry={2.6} className={s.ring} />
                {[-1, 1].map((dir) =>
                  [0, 1, 2, 3].map((j) => <circle key={`${dir}${j}`} r={1.5 - j * 0.25} className={s.grain} style={{ "--fly-x": `${dir * (3 + j * 3.4)}px`, "--fly-y": `${-11 + j * 1.8}px` } as CSSProperties} />),
                )}
              </g>
            )}
            {mark !== null && (
              <g transform={`translate(${X(mark)} ${surface(mark)})`}>
                {phase === "aim" && held !== null && <ellipse rx={7 * u} ry={2.2 * u} className={s.grab} />}
                <g className={s.flag} data-ghost={ghost ? "" : undefined} data-set={res ? "" : undefined}>
                  <path d={`M0 ${1.6 * u} V${-13 * u}`} strokeWidth={1.2 * u} className={s.pole} />
                  <g transform={`translate(0 ${-13 * u}) scale(${(windDir || (r.flip ? -1 : 1)) * u} ${u})`}>
                    <g className={s.cloth}>
                      <path d="M0 .2 C2.8 -1.3 4.8 1.1 8.6 -.1 C7.7 1.9 7.7 4.2 8.6 6.1 C5.1 7.1 3 4.8 0 6.3Z" />
                      <path d="M5.4 .4 C4.8 2.4 4.9 4.6 5.5 6.3" className={s.fold} />
                    </g>
                    <circle r={1.3} cy={-0.4} className={s.knob} />
                  </g>
                </g>
              </g>
            )}
          </svg>
          {windDir !== 0 && (
            <span className={s.windTag} data-side={r.flip ? "right" : "left"} data-testid="lob-wind" role="img" aria-label={`Wind to the ${windDir > 0 ? "right" : "left"}, strength ${windLevel} of 3`}>
              Wind
              <svg viewBox="0 0 40 14" aria-hidden style={windDir < 0 ? { scale: "-1 1" } : undefined}>
                {[0, 1, 2].map((j) => (
                  <path key={j} d={`M${3 + j * 13} 2 l6 5 l-6 5`} data-on={j < windLevel || undefined} />
                ))}
              </svg>
            </span>
          )}
          {landed && res?.tier === "perfect" && <span className={ui.flash} />}
        </div>
        <Aside
          goal={
            <>
              <b data-words>Where does it land?</b>
              {windDir === 0 ? "No wind this time" : `The wind pushes it to the ${windDir > 0 ? "right" : "left"}`}
            </>
          }
          hint={phase === "aim" ? "Slide to adjust, let go to plant the flag." : res ? null : "It vanishes mid-air. Keep your eye on the curve."}
          result={res && landed ? { tier: res.tier, detail } : null}
          next={res && landed ? { text: index + 1 < ROUNDS ? "Next throw" : "See results", onClick: next, testId: "lob-next" } : null}
        />
      </div>
    </div>
  );
}

/** Streaks of air and a few leaves blown across the board. More of them, and faster, in a strong wind. */
const Wind = memo(function Wind({ dir, level }: { dir: number; level: number }) {
  const blow = (top: number, j: number, secs: number): CSSProperties => ({ top: `${top}%`, animationDuration: `${secs}s`, animationDelay: `${-j * 0.83 * secs * 0.4}s` });
  return (
    <span className={s.wind} data-dir={dir} aria-hidden>
      {[14, 27, 41, 53].map((top, j) => (
        <span key={top} className={s.blow} style={blow(top, j, 4.4 - level * 0.8 + (j % 2) * 0.5)}>
          <svg viewBox="0 0 120 22" className={s.gust}>
            <path d={j % 2 ? "M4 16 H92 C108 16 108 2 98 3 C91 4 92 12 98 11" : "M20 7 H110 M4 15 H78"} />
          </svg>
        </span>
      ))}
      {Array.from({ length: 2 + level }, (_, j) => (
        <span key={j} className={s.blow} style={blow(20 + ((j * 37) % 44), j + 0.5, 5.2 - level * 0.9 + (j % 3) * 0.6)}>
          <svg viewBox="0 0 18 12" className={s.leaf}>
            <path d="M0 6 C4 -2 13 -2 18 5 C13 13 4 13 0 6Z" />
          </svg>
        </span>
      ))}
    </span>
  );
});
