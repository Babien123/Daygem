import type { Part } from "./logic";

export const GADGET_COLORS = ["#a597ff", "#ffd36e", "#5fd4c4", "#f07f9c", "#7cb8ff"] as const;

const f = (v: number) => Math.round(v * 100) / 100;

/** One part as an SVG element. */
export function PartShape({ p, fill, stroke }: { p: Part; fill: string; stroke?: string }) {
  const common = { fill, stroke, strokeWidth: stroke ? 0.9 : undefined, strokeLinejoin: "round" as const };
  const x0 = p.x - p.w / 2;
  const y0 = p.y - p.h / 2;
  if (p.kind === "rect") return <rect x={f(x0)} y={f(y0)} width={p.w} height={p.h} {...common} />;
  if (p.kind === "circle") return <ellipse cx={p.x} cy={p.y} rx={f(p.w / 2)} ry={f(p.h / 2)} {...common} />;
  if (p.kind === "pill") return <rect x={f(x0)} y={f(y0)} width={p.w} height={p.h} rx={f(Math.min(p.w, p.h) / 2)} {...common} />;
  const x1 = p.x + p.w / 2;
  const y1 = p.y + p.h / 2;
  const pts =
    p.dir === 0 ? [[x0, y1], [x1, y1], [p.x, y0]]
    : p.dir === 1 ? [[x0, y0], [x0, y1], [x1, p.y]]
    : p.dir === 2 ? [[x0, y0], [x1, y0], [p.x, y1]]
    : [[x1, y0], [x1, y1], [x0, p.y]];
  return <polygon points={pts.map(([a, b]) => `${f(a!)},${f(b!)}`).join(" ")} {...common} />;
}

/** The gadget in colour, or its shadow in one flat colour. */
export function Gadget({ parts, shadow }: { parts: readonly Part[]; shadow?: string }) {
  return (
    <>
      {parts.map((p, i) =>
        shadow ? (
          <PartShape key={i} p={p} fill={shadow} />
        ) : (
          <g key={i}>
            <PartShape p={p} fill={GADGET_COLORS[p.color] ?? GADGET_COLORS[0]} stroke="#0e0e14" />
            {/* A soft sheen from above (the gradient is defined once by the game view). */}
            <PartShape p={p} fill="url(#shadow-sheen)" />
          </g>
        ),
      )}
    </>
  );
}
