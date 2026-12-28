"use client";

import { geoInterpolate } from "d3-geo";
import { useEffect, useRef } from "react";
import { useSize } from "@/games/kit/useSize";
import { mapProjection, WORLD } from "@/games/pinpoint/logic";
import s from "./Ballpark.module.css";

type V3 = [number, number, number];
interface Place {
  name: string;
  country: string;
  lon: number;
  lat: number;
}
/** Where the globe is looked at from, and how big it is (radius in px). */
interface View {
  lon: number;
  lat: number;
  r: number;
}

const RAD = Math.PI / 180;
const SPIN_MS = 950;
const ARC_MS = 1000;
/** How far below the route the eye is at the most, so that the route bulges up from the globe. */
const TILT = 28 * RAD;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const vec = (lon: number, lat: number): V3 => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

let coasts: Float32Array[] | null = null;
/** Every coastline as points on a ball, x y z after each other. Read back from the flat map the first time a globe is shown. */
function land(): Float32Array[] {
  if (coasts) return coasts;
  const p = mapProjection();
  coasts = WORLD.countries.flatMap((c) =>
    c.d
      .split("M")
      .filter(Boolean)
      .map((ring) => {
        const n = ring.match(/-?[\d.]+/g)!.map(Number);
        const out = new Float32Array((n.length / 2) * 3);
        for (let i = 0; i < n.length / 2; i++) out.set(vec(...(p.invert!([n[i * 2]!, n[i * 2 + 1]!]) as [number, number])), i * 3);
        return out;
      }),
  );
  return coasts;
}

/** The lines of longitude and latitude, every 30 degrees. */
const GRID: V3[][] = [
  ...Array.from({ length: 12 }, (_, i) => Array.from({ length: 33 }, (_, j) => vec(i * 30, -80 + j * 5))),
  ...[-60, -30, 0, 30, 60].map((lat) => Array.from({ length: 73 }, (_, j) => vec(j * 5, lat))),
];

/** Looks at the middle of the route, a little from the south, close enough to tell the two cities apart. */
function viewOf(a: Place, b: Place, w: number, h: number): View {
  const va = vec(a.lon, a.lat);
  const vb = vec(b.lon, b.lat);
  const mid = unit([va[0] + vb[0], va[1] + vb[1], va[2] + vb[2]]);
  let side = unit(cross(va, vb));
  if (side[2] > 0) side = [-side[0], -side[1], -side[2]];
  const least = Math.min(w, h);
  const apart = Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]);
  // The whole globe with a pin on its edge has to fit, also on a small phone.
  const r = clamp((least * 0.36) / apart, Math.min(least * 0.45, least / 2 - 24), least * 1.5);
  // Close up the same tilt would push the cities off the board.
  const tilt = Math.min(TILT, Math.asin(Math.min(1, (least * 0.1) / r)) + (r < least * 0.5 ? TILT : 0));
  const eye = unit([mid[0] * Math.cos(tilt) + side[0] * Math.sin(tilt), mid[1] * Math.cos(tilt) + side[1] * Math.sin(tilt), mid[2] * Math.cos(tilt) + side[2] * Math.sin(tilt)]);
  return { lon: Math.atan2(eye[1], eye[0]) / RAD, lat: Math.asin(eye[2]) / RAD, r };
}

type Box = readonly [x: number, y: number, w: number, h: number];
const overlap = (p: Box, q: Box) => Math.max(0, Math.min(p[0] + p[2], q[0] + q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[1] + p[3], q[1] + q[3]) - Math.max(p[1], q[1]));

/** Where a name tag can stand by its pin, best first: under it, over it, right of it, left of it. */
const SPOTS: ((tw: number, th: number) => [number, number])[] = [(tw) => [-tw / 2, 9], (tw, th) => [-tw / 2, -48 - th], (_, th) => [19, -26 - th / 2], (tw, th) => [-19 - tw, -26 - th / 2]];
const spotAt = (spot: number, [x, y]: readonly [number, number, number], [tw, th]: readonly [number, number], w: number, h: number): Box => {
  const [dx, dy] = SPOTS[spot]!(tw, th);
  return [clamp(x + dx, 8, w - tw - 8), clamp(y + dy, 8, h - th - 8), tw, th];
};

/** The places for the two tags where they hide least of the pins, of the way between them and of each other. */
function bestSpots(tips: (readonly [number, number, number])[], sizes: (readonly [number, number])[], way: (readonly [number, number, number])[], w: number, h: number): [number, number] {
  const hidden = [...tips.map(([x, y]): Box => [x - 15, y - 41, 30, 43]), ...way.map(([x, y]): Box => [x - 4, y - 4, 8, 8])];
  let best: [number, number] = [0, 0];
  let least = Infinity;
  for (let i = 0; i < SPOTS.length; i++) {
    for (let j = 0; j < SPOTS.length; j++) {
      const p = spotAt(i, tips[0]!, sizes[0]!, w, h);
      const q = spotAt(j, tips[1]!, sizes[1]!, w, h);
      const cost = overlap(p, q) * 3 + hidden.reduce((n, box) => n + overlap(p, box) + overlap(q, box), 0) + (i + j) * 6;
      if (cost < least) [least, best] = [cost, [i, j]];
    }
  }
  return best;
}

/** A pin with its tip at (x, y). */
function pin(c: CanvasRenderingContext2D, x: number, y: number, k: number, hi: string, lo: string, edge: string) {
  if (k <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.fillStyle = "rgba(6, 40, 96, 0.4)";
  c.beginPath();
  c.ellipse(3, 1, 9, 4, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-3, -9, -13, -15, -13, -26);
  c.arc(0, -26, 13, Math.PI, 0);
  c.bezierCurveTo(13, -15, 3, -9, 0, 0);
  const g = c.createLinearGradient(-8, -38, 8, -4);
  g.addColorStop(0, hi);
  g.addColorStop(1, lo);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 1.6;
  c.strokeStyle = edge;
  c.stroke();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(0, -26, 5.2, 0, 7);
  c.fill();
  c.restore();
}

/** A globe that turns to the two cities. With `reveal` the way between them rises from the first to the second. */
export function Globe({ a, b, reveal }: { a: Place; b: Place; reveal: boolean }) {
  const [ref, { w, h }] = useSize();
  const canvas = useRef<HTMLCanvasElement>(null);
  const tagA = useRef<HTMLDivElement>(null);
  const tagB = useRef<HTMLDivElement>(null);
  const view = useRef<View | null>(null);
  const spin = useRef({ from: { lon: 0, lat: 0, r: 0 }, to: { lon: 0, lat: 0, r: 0 }, at: 0 });
  const rise = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (!w || !h) return;
    const to = viewOf(a, b, w, h);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The first time it comes turning in from the side, after that from where it was.
    const from = view.current ?? { lon: to.lon - 70, lat: to.lat * 0.4, r: Math.min(w, h) * 0.4 };
    spin.current = { from, to, at: performance.now() - (still ? SPIN_MS : 0) };
  }, [a, b, w, h]);
  useEffect(() => {
    rise.current = reveal ? performance.now() : 0;
  }, [reveal]);

  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c || !w || !h) return;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    // The pins stand up from their cities: leave a little more room over the globe than under it.
    const [cx, cy] = [w / 2, h / 2 + 13];
    const va = vec(a.lon, a.lat);
    const vb = vec(b.lon, b.lat);
    const along = geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
    const theta = Math.acos(clamp(dot(va, vb), -1, 1));
    const lift = Math.min(0.34, theta * 0.42);
    const route = Array.from({ length: 65 }, (_, i) => {
      const [lon, lat] = along(i / 64);
      return { on: vec(lon, lat), up: 1 + lift * Math.sin((Math.PI * i) / 64) };
    });

    /** How the globe is turned in a view, and where a place on it (or over it, far > 1) then is on the board. */
    const look = ({ lon, lat, r }: View) => {
      const eye = vec(lon, lat);
      const right: V3 = [-Math.sin(lon * RAD), Math.cos(lon * RAD), 0];
      const up = cross(eye, right);
      return { eye, right, up, put: (v: V3, far = 1) => [cx + dot(v, right) * r * far, cy - dot(v, up) * r * far, dot(v, eye)] as const };
    };
    // Where the tags go is settled for the view it turns to, so that they don't jump while it turns.
    const tags = [tagA.current!, tagB.current!];
    const sizes = tags.map((tag) => [tag.offsetWidth, tag.offsetHeight] as const);
    const there = look(spin.current.to).put;
    const spots = bestSpots([there(va), there(vb)], sizes, route.filter((_, i) => i % 4 === 0).map((p) => there(p.on, p.up)), w, h);

    const draw = (now: number) => {
      const sp = spin.current;
      const t = clamp((now - sp.at) / SPIN_MS, 0, 1);
      const e = ease(t);
      const [lon, lat] = t >= 1 ? [sp.to.lon, sp.to.lat] : geoInterpolate([sp.from.lon, sp.from.lat], [sp.to.lon, sp.to.lat])(e);
      const R = sp.from.r * (sp.to.r / sp.from.r) ** e;
      view.current = { lon, lat, r: R };
      const { eye, right, up, put } = look(view.current);

      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      // The air round it, then the sea.
      const air = c.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.17);
      air.addColorStop(0, "rgba(150, 226, 255, 0.85)");
      air.addColorStop(0.35, "rgba(110, 200, 255, 0.35)");
      air.addColorStop(1, "rgba(110, 200, 255, 0)");
      c.fillStyle = air;
      c.beginPath();
      c.arc(cx, cy, R * 1.17, 0, 7);
      c.fill();
      const sea = c.createRadialGradient(cx - R * 0.35, cy - R * 0.42, R * 0.05, cx, cy, R);
      sea.addColorStop(0, "#8fe6ff");
      sea.addColorStop(0.45, "#33b4ee");
      sea.addColorStop(1, "#1579cf");
      c.fillStyle = sea;
      c.beginPath();
      c.arc(cx, cy, R, 0, 7);
      c.fill();
      c.save();
      c.clip();
      c.lineWidth = 1;
      c.strokeStyle = "rgba(255, 255, 255, 0.28)";
      c.beginPath();
      for (const line of GRID) {
        let pen = false;
        for (const v of line) {
          const [x, y, z] = put(v);
          if (z > 0) pen ? c.lineTo(x, y) : c.moveTo(x, y);
          pen = z > 0;
        }
      }
      c.stroke();
      // Land. What has gone round the edge is pulled back to it, so a country is cut off cleanly there.
      c.beginPath();
      for (const ring of land()) {
        let seen = false;
        for (let i = 0; i < ring.length && !seen; i += 3) seen = ring[i]! * eye[0] + ring[i + 1]! * eye[1] + ring[i + 2]! * eye[2] > 0;
        if (!seen) continue;
        for (let i = 0; i < ring.length; i += 3) {
          const [vx, vy, vz] = [ring[i]!, ring[i + 1]!, ring[i + 2]!];
          let x = vx * right[0] + vy * right[1];
          let y = vx * up[0] + vy * up[1] + vz * up[2];
          if (vx * eye[0] + vy * eye[1] + vz * eye[2] < 0) {
            const n = Math.hypot(x, y) || 1;
            x /= n;
            y /= n;
          }
          if (i) c.lineTo(cx + x * R, cy - y * R);
          else c.moveTo(cx + x * R, cy - y * R);
        }
        c.closePath();
      }
      const ground = c.createRadialGradient(cx - R * 0.35, cy - R * 0.42, R * 0.05, cx, cy, R);
      ground.addColorStop(0, "#b4f09a");
      ground.addColorStop(0.5, "#5fd08a");
      ground.addColorStop(1, "#2ba578");
      c.fillStyle = ground;
      c.fill();
      c.strokeStyle = "rgba(14, 104, 84, 0.75)";
      c.lineWidth = clamp(R / 380, 0.6, 1.4);
      c.lineJoin = "round";
      c.stroke();
      // It is round: darker toward the edge, away from the light.
      const shade = c.createRadialGradient(cx - R * 0.22, cy - R * 0.28, R * 0.5, cx, cy, R * 1.02);
      shade.addColorStop(0, "rgba(10, 60, 150, 0)");
      shade.addColorStop(1, "rgba(10, 50, 150, 0.5)");
      c.fillStyle = shade;
      c.fillRect(cx - R, cy - R, R * 2, R * 2);
      c.restore();

      const A = put(va);
      const B = put(vb);
      // The way between them: its shadow on the ground, and the arc over it.
      const drawn = rise.current ? ease(clamp((now - rise.current) / ARC_MS, 0, 1)) : 0;
      if (drawn > 0) {
        const n = Math.max(2, Math.round(drawn * route.length));
        c.lineCap = "round";
        c.setLineDash([1, 7]);
        c.lineWidth = 3;
        c.strokeStyle = "rgba(8, 48, 110, 0.75)";
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const [x, y] = put(route[i]!.on);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.stroke();
        c.setLineDash([]);
        c.beginPath();
        let head = A as readonly [number, number, number];
        for (let i = 0; i < n; i++) {
          head = put(route[i]!.on, route[i]!.up);
          if (i) c.lineTo(head[0], head[1]);
          else c.moveTo(head[0], head[1]);
        }
        for (const [width, color] of [[13, "rgba(255, 190, 60, 0.35)"], [6.5, "#ff9f1a"], [3, "#fff0b8"]] as const) {
          c.lineWidth = width;
          c.strokeStyle = color;
          c.stroke();
        }
        if (drawn < 1) {
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(head[0], head[1], 6, 0, 7);
          c.fill();
        }
      }
      const drop = clamp((t - 0.55) / 0.35, 0, 1);
      const bounce = drop < 1 ? 1 - (1 - drop) ** 2 * Math.cos(drop * 9) : 1;
      const pins = [
        { at: A, hi: "#d9c4ff", lo: "#6a32e8", edge: "#3b139c" },
        { at: B, hi: "#ffd884", lo: "#f0700c", edge: "#8a3404" },
      ];
      for (const q of [...pins].sort((x, y) => x.at[1] - y.at[1])) if (q.at[2] > 0) pin(c, q.at[0], q.at[1], bounce, q.hi, q.lo, q.edge);
      tags.forEach((tag, i) => {
        const [x, y] = spotAt(spots[i]!, pins[i]!.at, sizes[i]!, w, h);
        tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        tag.style.opacity = String(drop);
      });
      if (t < 1 || (rise.current && now - rise.current < ARC_MS + 60)) raf.current = requestAnimationFrame(draw);
    };
    raf.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf.current);
  }, [a, b, reveal, w, h]);

  return (
    <div ref={ref} className={s.globe} role="img" aria-label={`Map with ${a.name} and ${b.name}`}>
      <canvas ref={canvas} className={s.canvas} />
      {[a, b].map((p, i) => (
        <div key={i} ref={i ? tagB : tagA} className={s.tag} data-side={i ? "b" : "a"}>
          <b>{p.name}</b>
          {p.country}
        </div>
      ))}
    </div>
  );
}
