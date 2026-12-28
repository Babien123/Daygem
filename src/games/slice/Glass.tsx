import { type CSSProperties, useEffect, useMemo, useRef } from "react";
import { basis, dot, flatten, hullOf, pieces, project, type Round, shapeName, toCamera, type V3 } from "./logic";
import s from "./Slice.module.css";

/** One unit of the solid on screen. */
const S = 60;
const LIGHT: V3 = [-0.35, -0.55, 0.76];
/** The halves part first, then the cut turns to face you. */
const PART_MS = 620;
const TURN_MS = 950;

type P2 = [number, number];
const pts = (ps: readonly (readonly [number, number])[]) => ps.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Ice blue glass: deep where the lamp doesn't reach, nearly white where it does. */
const RAMP: [number, number, number][] = [[22, 104, 200], [58, 180, 246], [206, 243, 255]];
const glass = (k: number) => {
  const at = Math.max(0, Math.min(0.999, k)) * 2;
  const [p, n] = [RAMP[Math.floor(at)]!, RAMP[Math.floor(at) + 1]!];
  return `rgb(${p.map((v, i) => Math.round(v + (n[i]! - v) * (at % 1))).join(", ")})`;
};
/** The same face a little smaller: the bevel catches the light round it. */
const inner = (ps: P2[]): P2[] => {
  const cx = ps.reduce((a, p) => a + p[0], 0) / ps.length;
  const cy = ps.reduce((a, p) => a + p[1], 0) / ps.length;
  return ps.map(([x, y]) => [cx + (x - cx) * 0.8, cy + (y - cy) * 0.8]);
};

interface Drawn {
  key: string;
  points: P2[];
  shade: number;
  cut: boolean;
  depth: number;
}

/** The faces of a convex solid that we see, back to front, and the ones behind. */
function drawSolid(verts: V3[], r: Round, cutNormal: V3 | null) {
  const { points, faces, normals } = hullOf(verts);
  const cam = toCamera(r.view);
  const front: Drawn[] = [];
  const back: P2[][] = [];
  faces.forEach((f, i) => {
    const n = normals[i]!;
    const at = f.map((j) => project(points[j]!, r.view));
    const ps = at.map(([x, y]): P2 => [x * S, y * S]);
    if (dot(n, cam) <= 1e-4) back.push(ps);
    else front.push({ key: `f${i}`, points: ps, shade: Math.max(0, dot(n, LIGHT)), cut: !!cutNormal && Math.abs(Math.abs(dot(n, cutNormal)) - 1) < 1e-4, depth: at.reduce((a, p) => a + p[2], 0) / f.length });
  });
  return { front: front.sort((a, b) => b.depth - a.depth), back };
}

function Faces({ front }: { front: Drawn[] }) {
  return front.map((f) => (
    <g key={f.key}>
      <polygon points={pts(f.points)} fill={f.cut ? "url(#slice-gold)" : glass(f.shade)} className={f.cut ? s.cutFace : s.face} />
      {!f.cut && <polygon points={pts(inner(f.points))} className={s.bevel} />}
    </g>
  ));
}

/** A solid with a sheet of glass through it. At the answer the halves part and the cut turns until you see it face on. */
export function Glass({ r, reveal }: { r: Round; reveal: boolean }) {
  const data = useMemo(() => {
    const P = (p: V3): P2 => {
      const [x, y] = project(p, r.view);
      return [x * S, y * S];
    };
    const whole = drawSolid(r.verts, r, null);
    const halves = pieces(r.verts, r.n, r.d, r.cut).map((v) => drawSolid(v, r, r.n));
    // Which half is nearer the camera: draw the far one first.
    const cam = toCamera(r.view);
    const farFirst = dot(r.n, cam) < 0;
    // How the halves part on screen: along the cut's normal.
    const o = P([0, 0, 0]);
    const t = P(r.n);
    const L = Math.hypot(t[0] - o[0], t[1] - o[1]) || 1;
    const along: P2 = [(t[0] - o[0]) / L, (t[1] - o[1]) / L];
    // The cut's outline, each edge marked by whether it runs over a face we can see.
    const { points, faces, normals } = hullOf(r.verts);
    const edges = r.cut.map((a, i) => {
      const b = r.cut[(i + 1) % r.cut.length]!;
      const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const fi = faces.findIndex((f, j) => Math.abs(dot(normals[j]!, m) - dot(normals[j]!, points[f[0]!]!)) < 1e-4);
      return { d: `M${pts([P(a)])}L${pts([P(b)])}`, seen: fi >= 0 && dot(normals[fi]!, cam) > 1e-4 };
    });
    // The sheet: a square in the cut's plane, centred on the cut.
    const [u, v] = basis(r.n);
    const c = [0, 1, 2].map((i) => r.cut.reduce((acc, p) => acc + p[i]! / r.cut.length, 0)) as unknown as V3;
    const R = 1.75;
    const corner = (a: number, b: number) => P([0, 1, 2].map((i) => c[i]! + (u[i]! * a + v[i]! * b) * R) as unknown as V3);
    const sheet = [corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)];
    const streak = [corner(1, 0.45), corner(1, 0.1), corner(-0.1, -1), corner(-0.45, -1)];
    const all = [...sheet, ...r.verts.map(P)];
    const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
    const pad = 14;
    const h = Math.max(...ys) - Math.min(...ys) + 2 * pad;
    // Never narrower than the stage: the answer needs room beside the solid.
    const w = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * pad, h * 1.28);
    const box = { x: (Math.max(...xs) + Math.min(...xs) - w) / 2, y: Math.min(...ys) - pad, w, h };
    const floor = Math.max(...r.verts.map((p) => P(p)[1]));
    return { whole, halves, farFirst, along, edges, sheet, streak, box, cut: r.cut.map(P), centre: P(c), floor, turn: turning(r, P) };
  }, [r]);
  const { whole, halves, farFirst, along, edges, sheet, streak, box, cut, turn } = data;
  const mid: P2 = [box.x + box.w / 2, box.y + box.h / 2];
  // The parted solid makes room on the left; the cut comes to rest on the right.
  const small = 0.62;
  const aside: P2 = [mid[0] - box.w * 0.23, mid[1] - box.h * 0.07];
  const rest: P2 = [mid[0] + box.w * 0.25, mid[1] - box.h * 0.07];
  const size = Math.min(box.w * 0.22, box.h * 0.34);

  const plate = useRef<SVGGElement>(null);
  useEffect(() => {
    const el = plate.current;
    if (!reveal || !el) return;
    const [lip, top] = el.querySelectorAll("polygon");
    // Where the cut lies in the parted solid, once that has moved aside.
    const from: P2 = [aside[0] + (data.centre[0] - mid[0]) * small, aside[1] + (data.centre[1] - mid[1]) * small];
    const draw = (e: number) => {
      const shape = turn(e, S * small, size);
      const [x, y] = [from[0] + (rest[0] - from[0]) * e, from[1] + (rest[1] - from[1]) * e - Math.sin(e * Math.PI) * box.h * 0.12];
      top!.setAttribute("points", pts(shape.map(([a, b]) => [a + x, b + y])));
      lip!.setAttribute("points", pts(shape.map(([a, b]) => [a + x, b + y + 7 * e])));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(1);
    draw(0);
    const start = performance.now() + PART_MS;
    let raf = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / TURN_MS);
      draw(t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal, data]);

  return (
    <svg viewBox={`${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`} className={s.svg} role="img" aria-label={`A ${r.label} cut by a flat sheet`}>
      <defs>
        <linearGradient id="slice-gold" x1="0.1" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#ffce3c" />
          <stop offset="1" stopColor="#ffa31a" />
        </linearGradient>
      </defs>
      {!reveal ? (
        <>
          <ellipse cx={mid[0]} cy={Math.min(data.floor + 16, box.y + box.h - 8)} rx={92} ry={15} className={s.shadow} />
          <g className={s.solid}>
            {whole.back.map((ps, i) => (
              <polygon key={i} points={pts(ps)} className={s.back} />
            ))}
            <Faces front={whole.front} />
            {whole.back.map((ps, i) => (
              <polygon key={i} points={pts(ps)} className={s.hidden} />
            ))}
            <g className={s.pane} style={{ "--px": `${(along[0] * 150).toFixed(0)}px`, "--py": `${(along[1] * 150).toFixed(0)}px` } as CSSProperties}>
              <polygon points={pts(sheet)} className={s.sheet} />
              <polygon points={pts(streak)} className={s.streak} />
            </g>
            <g className={s.cut}>
              <polygon points={pts(cut)} className={s.inside} />
              {edges.map((e, i) => (
                <g key={i} data-seen={e.seen || undefined}>
                  <path d={e.d} className={s.halo} />
                  <path d={e.d} className={s.line} />
                </g>
              ))}
              <polygon points={pts(cut)} pathLength={1} className={s.glint} />
            </g>
          </g>
        </>
      ) : (
        <>
          <g className={s.aside} style={{ "--ax": `${(aside[0] - mid[0] * small).toFixed(1)}px`, "--ay": `${(aside[1] - mid[1] * small).toFixed(1)}px`, "--as": small } as CSSProperties}>
            {(farFirst ? [0, 1] : [1, 0]).map((h) => (
              <g key={h} className={s.half} style={{ "--px": `${((h === 0 ? 1 : -1) * along[0] * 34).toFixed(1)}px`, "--py": `${((h === 0 ? 1 : -1) * along[1] * 34).toFixed(1)}px` } as CSSProperties}>
                <Faces front={halves[h]!.front} />
              </g>
            ))}
          </g>
          <g ref={plate} className={s.plate}>
            <polygon className={s.plateLip} />
            <polygon className={s.plateTop} fill="url(#slice-gold)" />
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * The cut turning from how it lies in the solid (e = 0) to how its answer shows it (e = 1), round its own centre.
 * Both are the flat shape put through a 2 x 2 matrix. Taking the turn out of the first one and easing that apart
 * from the rest makes it swing round like a plate, where easing the corners straight would shrink it on the way.
 */
function turning(r: Round, P: (p: V3) => P2) {
  const flat = flatten(r.cut, r.n);
  const cx = flat.reduce((a, p) => a + p[0], 0) / flat.length;
  const cy = flat.reduce((a, p) => a + p[1], 0) / flat.length;
  const own = flat.map(([x, y]): P2 => [x - cx, y - cy]);
  const far = Math.max(...own.map((p) => Math.hypot(p[0], p[1])));
  const [u, v] = basis(r.n);
  const o = P([0, 0, 0]);
  const col = (w: V3): P2 => [(P(w)[0] - o[0]) / S, (P(w)[1] - o[1]) / S];
  const [a, c] = col(u);
  const [b, d] = col(v);
  const turn0 = Math.atan2(c - b, a + d);
  const target = r.options[r.correct]!;
  const turn1 = Math.atan2(own.reduce((z, p, i) => z + p[0] * target[i]![1] - p[1] * target[i]![0], 0), own.reduce((z, p, i) => z + p[0] * target[i]![0] + p[1] * target[i]![1], 0));
  const swing = Math.atan2(Math.sin(turn1 - turn0), Math.cos(turn1 - turn0));
  const [c0, s0] = [Math.cos(-turn0), Math.sin(-turn0)];
  const M = [c0 * a - s0 * c, c0 * b - s0 * d, s0 * a + c0 * c, s0 * b + c0 * d] as const;
  return (e: number, scale: number, size: number): P2[] => {
    const k = (size / far) * e;
    const w = scale * (1 - e);
    const [m0, m1, m2, m3] = [M[0] * w + k, M[1] * w, M[2] * w, M[3] * w + k];
    const [co, si] = [Math.cos(turn0 + swing * e), Math.sin(turn0 + swing * e)];
    return own.map(([x, y]): P2 => {
      const [p, q] = [m0 * x + m1 * y, m2 * x + m3 * y];
      return [co * p - si * q, si * p + co * q];
    });
  };
}

/** An answer: the shape as a thick plate, seen face on. */
export function Shape({ poly }: { poly: readonly (readonly [number, number])[] }) {
  const p = poly.map(([x, y]) => `${x},${y}`).join(" ");
  return (
    <svg viewBox="-1.1 -1.08 2.2 2.32" className={s.shape} aria-hidden>
      <polygon points={p} transform="translate(0 0.13)" className={s.shapeLip} />
      <polygon points={p} className={s.shapeTop} />
    </svg>
  );
}

export const cutName = (r: Round) => shapeName(flatten(r.cut, r.n));
