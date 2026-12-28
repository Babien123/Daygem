"use client";

import { geoGraticule10, geoPath } from "d3-geo";
import { type CSSProperties, memo, type ReactNode, type Ref, type SVGProps, useEffect, useId, useMemo, useRef, useState } from "react";
import { HUES, type HueId, paint } from "@/components/play/palette";
import { mapProjection } from "@/games/pinpoint/logic";
import { WORLD } from "./atlas";
import { useSize } from "./useSize";
import k from "./Stage.module.css";
import m from "./MapBoard.module.css";

export type Box = [number, number, number, number]; // x, y, width, height in map units (see atlas.toMap)

/** Where the land meets the sea: its whole shape, and the same coast as lines cut up by the square of the map they lie in. */
export interface Coast {
  land: string;
  lines: string[];
}

/**
 * The coast round a number of outlines ("M1,2L3,4…Z"). Two countries follow the border they share in opposite directions,
 * and those borders are left out: the countries on top hide them. The lines are cut up because the browser goes through
 * all of a shape again for every part of the picture it touches. With the world in one shape the camera stuttered.
 */
export function coastOf(d: string, square = 60): Coast {
  const rings = (d.match(/M[^M]*/g) ?? []).map((ring) => ring.match(/-?[\d.]+,-?[\d.]+/g) ?? []);
  const steps = rings.flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]!] as const)).filter(([p, q]) => p !== q);
  const taken = new Set(steps.map(([p, q]) => `${p} ${q}`));
  const next = new Map<string, string[]>();
  for (const [p, q] of steps) if (!taken.has(`${q} ${p}`)) next.set(p, [...(next.get(p) ?? []), q]);

  let land = "";
  const lines = new Map<string, string>();
  for (const start of next.keys()) {
    while (next.get(start)?.length) {
      const loop = [start];
      for (let p = next.get(start)!.pop(); p && p !== start; p = next.get(p)?.pop()) loop.push(p);
      land += `M${loop.join("L")}Z`;
      let was = "";
      loop.forEach((p, i) => {
        const at = p.split(",").map((v) => Math.floor(Number(v) / square)).join();
        lines.set(at, `${lines.get(at) ?? ""}${at === was ? "" : `M${p}`}L${loop[i + 1] ?? start}`);
        was = at;
      });
    }
  }
  return { land, lines: [...lines.values()] };
}

let world: Coast | undefined;
const worldCoast = () => (world ??= coastOf(WORLD.countries.map((c) => c.d).join("")));

/** A coast, the whole world's if no other is given, in the look of .shallow, .edge or .coast. */
export const CoastLines = memo(function CoastLines({ coast = worldCoast(), look }: { coast?: Coast; look: "shallow" | "edge" | "coast" }) {
  return (
    <g className={m[look]}>
      {look === "edge" && <path d={coast.land} className={m.solid} />}
      {coast.lines.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
  );
});

type States = Record<string, string | undefined>;

const Countries = memo(function Countries({ states, fills }: { states?: States; fills?: Record<string, string> }) {
  return (
    <g className={m.land}>
      {WORLD.countries.map((c) => {
        const fill = fills?.[c.name];
        return <path key={c.name} d={c.d} data-name={c.name} data-state={states?.[c.name]} style={fill ? { fill } : undefined} data-painted={fill ? "1" : undefined} />;
      })}
    </g>
  );
});

/** Under the land: shallow water round the coasts, then the slab's thick lower edge, then the light along its top. */
export const LandBase = memo(function LandBase({ coast, u }: { coast?: Coast; u: number }) {
  return (
    <>
      <CoastLines look="shallow" coast={coast} />
      <g transform={`translate(0 ${(3.5 * u).toFixed(3)})`}>
        <CoastLines look="edge" coast={coast} />
      </g>
      <CoastLines look="coast" coast={coast} />
    </>
  );
});

/** The world from edge to edge on a wide board; on a narrower one as much of it as fills the height, round a point of your choice. */
export function worldBox(aspect: number, [cx]: [number, number] = [WORLD.width / 2, 0]): Box {
  const [top, h] = [14, WORLD.height - 44]; // Antarctica's coast, not all of it
  const w = h * aspect;
  if (w < WORLD.width) return [Math.min(Math.max(0, cx - w / 2), WORLD.width - w), top, w, h];
  return [(WORLD.width - w) / 2, top, w, h];
}

/** The lines of latitude and longitude, for a class of .grid. */
export const mapGrid = () => geoPath(mapProjection())(geoGraticule10()) ?? "";

/** Where on the map a click landed, in map units. */
export function mapPoint(svg: SVGSVGElement, e: { clientX: number; clientY: number }): [number, number] {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
  return [p.x, p.y];
}

/** The smallest view in the board's own shape that holds all of `box`. */
export function growTo([x, y, w, h]: Box, aspect: number): Box {
  return w / h < aspect ? [x + w / 2 - (h * aspect) / 2, y, h * aspect, h] : [x, y + h / 2 - w / aspect / 2, w, w / aspect];
}

/** The camera glides to each new view. The zoom runs on a log scale, so it feels as fast all the way. */
function useCamera(to: Box, ready: boolean, ms: number): Box {
  const [box, setBox] = useState(to);
  const now = useRef(to);
  const started = useRef(false);
  const key = to.map((v) => v.toFixed(2)).join();
  useEffect(() => {
    const jump = !started.current || ms <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ready) started.current = true;
    const from = now.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t1: number) => {
      const t = jump ? 1 : Math.min(1, Math.max(0, t1 - t0) / ms);
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const w = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * e);
      const h = Math.exp(Math.log(from[3]) + (Math.log(to[3]) - Math.log(from[3])) * e);
      // The middle follows the zoom, so what you are flying to stays in the picture.
      const f = Math.abs(to[2] - from[2]) < 0.01 ? e : (w - from[2]) / (to[2] - from[2]);
      const cx = from[0] + from[2] / 2 + (to[0] + to[2] / 2 - from[0] - from[2] / 2) * f;
      const cy = from[1] + from[3] / 2 + (to[1] + to[3] / 2 - from[1] - from[3] / 2) * f;
      now.current = t >= 1 ? to : [cx - w / 2, cy - h / 2, w, h];
      setBox(now.current);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    if (jump) step(t0);
    else raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, ms]);
  return started.current ? box : to;
}

/** The colours of a map: the sea takes one hue, the land another (the game's room and something that stands out on it). */
export function mapPaint(sea: HueId, land: HueId): CSSProperties {
  const s = HUES[sea];
  const l = HUES[land];
  return {
    "--sea-hi": s.hi, "--sea-mid": s.mid, "--sea-lo": s.lo, "--sea-a": s.a, "--sea-t": s.tint,
    "--land-a": l.a, "--land-b": l.b, "--land-lo": l.lo, "--land-t": l.tint,
  } as CSSProperties;
}

/** Little waves on the sea, drifting. */
function Waves() {
  const id = useId();
  return (
    <svg className={m.waves} aria-hidden>
      <defs>
        <pattern id={id} width="96" height="64" patternUnits="userSpaceOnUse">
          <path d="M10 18q5-5 10 0t10 0M58 48q5-5 10 0t10 0" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/**
 * A map to play on: a slab of sea with thick land on it. It fills whatever space it is given and shows what `view`
 * asks for in the shape it got; the camera glides when the answer changes.
 *
 *   <MapBoard sea="violet" land="indigo" view={(aspect) => fitBox(points, aspect)} states={{ Sweden: "good" }}
 *     over={<div className={m.place}>…</div>}>
 *     {(u) => <MapPin x={…} y={…} u={u} />}
 *   </MapBoard>
 *
 * `u` is how many map units one screen pixel is: multiply by it and pins and names keep their size however far in you are.
 * States a country can have: hero, good, bad, near, given, gold, dim (see MapBoard.module.css).
 */
export function MapBoard({
  sea = "blue",
  land = "green",
  view,
  ms = 750,
  states,
  fills,
  countries = true,
  children,
  over,
  className = "",
  svgRef,
  svgProps,
  ...rest
}: {
  sea?: HueId;
  land?: HueId;
  /** What to show, for a board of this shape and this size in pixels. */
  view: (aspect: number, size: { w: number; h: number }) => Box;
  ms?: number;
  states?: States;
  /** Countries with a colour of their own: name to colour. */
  fills?: Record<string, string>;
  /** false = the game draws its own land (give it a <LandBase coast u /> underneath) */
  countries?: boolean;
  children?: (u: number, box: Box) => ReactNode;
  over?: ReactNode;
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
  svgProps?: SVGProps<SVGSVGElement> & Record<`data-${string}`, unknown>;
} & Record<`data-${string}`, unknown>) {
  const [ref, size] = useSize();
  const aspect = size.h ? size.w / size.h : 1.6;
  const target = view(aspect, size.w ? size : { w: 600, h: 375 });
  const box = useCamera(target, size.w > 0, ms);
  const u = box[2] / (size.w || 600);
  const colours = useMemo(() => mapPaint(sea, land), [sea, land]);
  return (
    <div {...rest} ref={ref} className={`${k.stage} ${m.board} ${className}`} style={colours}>
      <Waves />
      <svg {...svgProps} ref={svgRef} viewBox={box.map((v) => v.toFixed(3)).join(" ")} className={`${m.map} ${svgProps?.className ?? ""}`}>
        <Rose box={box} u={u} />
        {countries && <LandBase u={u} />}
        {countries && <Countries states={states} fills={fills} />}
        {children?.(u, box)}
      </svg>
      {over}
    </div>
  );
}

/** A compass rose in the open sea under the world, for boards so tall that the world leaves half of it empty. */
function Rose({ box, u }: { box: Box; u: number }) {
  const room = (box[1] + box[3] - WORLD.height) / u;
  if (room < 150 || box[2] < WORLD.width * 0.9) return null;
  return (
    <g transform={`translate(${WORLD.width / 2} ${(WORLD.height + (room * 0.43) * u).toFixed(1)}) scale(${(u * Math.min(1, room / 210)).toFixed(4)})`} className={m.rose}>
      <circle r="52" />
      <circle r="38" />
      <path d="M0-70L9-9L70 0L9 9L0 70L-9 9L-70 0L-9-9Z" />
      <path d="M0-70L0 0L9-9ZM70 0L0 0L9 9ZM0 70L0 0L-9 9ZM-70 0L0 0L-9-9Z" className={m.roseLit} />
      <path d="M31-31L8-13L13-8ZM31 31L13 8L8 13ZM-31 31L-8 13L-13 8ZM-31-31L-13-8L-8-13Z" />
    </g>
  );
}

/** A line drawn from its start to its end: a flight, a border. `width` is in screen pixels. */
export function Route({ d, u, width = 4, delay = 0, colour = "#fff" }: { d: string; u: number; width?: number; delay?: number; colour?: string }) {
  return (
    <g style={{ "--delay": `${delay}ms` } as CSSProperties}>
      <path d={d} className={m.routeUnder} strokeWidth={(width + 5) * u} />
      <path d={d} className={m.route} stroke={colour} strokeWidth={width * u} pathLength={1} />
    </g>
  );
}

/** A country lifted off the map: thick, lit along its top, in a colour of its own. */
export function Lifted({ d, u, hue, className = "", lift = 5 }: { d: string; u: number; hue: HueId | "good" | "bad" | "near" | "hero"; className?: string; lift?: number }) {
  const id = useId();
  const own = hue in HUES ? paint(hue as HueId) : undefined;
  return (
    <g className={`${m.lifted} ${className}`} style={own} data-tone={own ? undefined : hue}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={m.stopA} />
          <stop offset="1" className={m.stopB} />
        </linearGradient>
      </defs>
      <path d={d} className={m.liftedShadow} transform={`translate(0 ${(lift * 1.4 * u).toFixed(3)})`} />
      {/* Copies a few pixels apart make a solid side, also where the shape is thin. */}
      {Array.from({ length: Math.max(1, Math.ceil(lift / 4)) }, (_, i, { length: n } = { length: Math.max(1, Math.ceil(lift / 4)) }) => (
        <path key={i} d={d} className={m.liftedEdge} transform={i ? `translate(0 ${((-lift * u * i) / n).toFixed(3)})` : undefined} />
      ))}
      <path d={d} className={m.liftedTop} fill={`url(#${id})`} transform={`translate(0 ${(-lift * u).toFixed(3)})`} />
    </g>
  );
}

interface Pin {
  x: number;
  y: number;
  tone?: HueId | "good" | "bad" | "near" | "hero";
  size?: number;
  delay?: number;
  label?: string;
  ring?: boolean;
  dot?: boolean;
}

/** A view with room for a pin and its name on every point. `size` is the board's, in pixels. */
export function fitPins(points: readonly (readonly [number, number])[], size: { w: number; h: number }, minWidth = 90): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const side = Math.min(size.w * 0.16, 60);
  const top = Math.min(size.h * 0.38, 74);
  const bottom = Math.min(size.h * 0.28, 66);
  const u = Math.max((x1 - x0) / (size.w - 2 * side), (y1 - y0) / (size.h - top - bottom), minWidth / size.w);
  return [(x0 + x1 - size.w * u) / 2, (y0 + y1 - (size.h + top - bottom) * u) / 2, size.w * u, size.h * u];
}

/** Which pins carry their name under the tip instead of over the head: where another pin or the edge of the view hides it. */
export function namesBelow(pins: readonly Pin[], u: number, box?: Box): boolean[] {
  const nameBox = (n: number, low: boolean) => {
    const { x, y, label = "", size = 1 } = pins[n]!;
    const px = u * size;
    const half = label.length * 4.4 + 5;
    return [x - half * px, y + (low ? 4 : -55) * px, x + half * px, y + (low ? 21 : -38) * px] as const;
  };
  const overlap = (a: readonly number[], b: readonly number[]) => Math.max(0, Math.min(a[2]!, b[2]!) - Math.max(a[0]!, b[0]!)) * Math.max(0, Math.min(a[3]!, b[3]!) - Math.max(a[1]!, b[1]!));
  const heads = pins.map(({ x, y, size = 1 }) => [x - 14 * size * u, y - 37 * size * u, x + 14 * size * u, y + 2 * size * u]);
  const low = pins.map(() => false);
  const taken: (readonly number[])[] = [];
  for (const n of [...pins.keys()].sort((a, b) => pins[a]!.y - pins[b]!.y)) {
    if (!pins[n]!.label) continue;
    const hidden = (under: boolean) => {
      const own = nameBox(n, under);
      const cut = box ? (own[2] - own[0]) * (Math.max(0, box[1] - own[1]) + Math.max(0, own[3] - box[1] - box[3])) : 0;
      return [...heads.filter((_, i) => i !== n), ...taken].reduce((sum, other) => sum + overlap(own, other), cut);
    };
    low[n] = hidden(false) > 0 && hidden(true) < hidden(false);
    taken.push(nameBox(n, low[n]!));
  }
  return low;
}

/**
 * A pin standing on the map, dropped in from above. `tone` is a hue, or good / bad / near / hero. Give it the view (`box`)
 * and its name moves sideways rather than out of the picture. `low` puts the name under the tip.
 */
export function MapPin({ x, y, u, tone = "gold", size = 1, delay = 0, label, ring = false, dot = false, low = false, box }: Pin & { u: number; low?: boolean; box?: Box }) {
  const id = useId();
  let aside = 0;
  if (box && label) {
    const px = u * size;
    const half = label.length * 4.4 + 9;
    aside = Math.max(half - (x - box[0]) / px, 0) - Math.max(half - (box[0] + box[2] - x) / px, 0);
  }
  const own = tone in HUES ? paint(tone as HueId) : undefined;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(u * size).toFixed(4)})`} className={m.pin} style={{ ...own, "--delay": `${delay}ms` } as CSSProperties} data-tone={own ? undefined : tone}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={m.stopA} />
          <stop offset="1" className={m.stopB} />
        </linearGradient>
      </defs>
      {ring && <circle r="20" className={m.pinRing} />}
      <ellipse rx="8" ry="3.4" className={m.pinShade} />
      {dot ? (
        <g className={m.pinBody}>
          <circle r="7.5" fill={`url(#${id})`} className={m.pinShape} />
        </g>
      ) : (
        <g className={m.pinBody}>
          <path d="M0 0C-2.2-7-12-12.6-12-22.6A12 12 0 1 1 12-22.6C12-12.6 2.2-7 0 0Z" fill={`url(#${id})`} className={m.pinShape} />
          <circle cy="-22.6" r="4.8" className={m.pinHole} />
        </g>
      )}
      {label && (
        <text x={aside} y={low ? 18 : dot ? -14 : -42} className={m.name}>
          {label}
        </text>
      )}
    </g>
  );
}

/** Several pins at once, the last one on top. Where two stand close, one of them carries its name under the tip. */
export function MapPins({ pins, u, box }: { pins: readonly (Pin & { id: string })[]; u: number; box?: Box }) {
  const low = namesBelow(pins, u, box);
  return pins.map(({ id, ...pin }, n) => <MapPin key={id} {...pin} u={u} low={low[n]} box={box} />);
}
