import { useId } from "react";
import type { Part } from "./logic";
import s from "./Shadow.module.css";

/** The colour of a part and the edge under it. They all stand out in front of an amber wall. */
const PAINT = [
  ["#8b62ff", "#43209e"],
  ["#fff0cd", "#c08a4c"],
  ["#17cdbd", "#066a6d"],
  ["#ff4f93", "#990f52"],
  ["#2f8bff", "#0f3e9e"],
] as const;

const f = (v: number) => Math.round(v * 100) / 100;

/** One part as an SVG element. */
export function PartShape({ p, ...paint }: { p: Part } & React.SVGProps<SVGPathElement>) {
  const x0 = p.x - p.w / 2;
  const y0 = p.y - p.h / 2;
  const x1 = p.x + p.w / 2;
  const y1 = p.y + p.h / 2;
  let d: string;
  if (p.kind === "rect") d = `M${f(x0)} ${f(y0)}H${f(x1)}V${f(y1)}H${f(x0)}Z`;
  else if (p.kind === "tri")
    d =
      p.dir === 0 ? `M${f(x0)} ${f(y1)}L${f(x1)} ${f(y1)}L${f(p.x)} ${f(y0)}Z`
      : p.dir === 1 ? `M${f(x0)} ${f(y0)}L${f(x0)} ${f(y1)}L${f(x1)} ${f(p.y)}Z`
      : p.dir === 2 ? `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y0)}L${f(p.x)} ${f(y1)}Z`
      : `M${f(x1)} ${f(y0)}L${f(x1)} ${f(y1)}L${f(x0)} ${f(p.y)}Z`;
  else {
    const rx = p.kind === "pill" ? Math.min(p.w, p.h) / 2 : p.w / 2;
    const ry = p.kind === "pill" ? rx : p.h / 2;
    const a = `a${f(rx)} ${f(ry)} 0 0 1`;
    d = `M${f(x0 + rx)} ${f(y0)}H${f(x1 - rx)}${a} ${f(rx)} ${f(ry)}V${f(y1 - ry)}${a} ${f(-rx)} ${f(ry)}H${f(x0 + rx)}${a} ${f(-rx)} ${f(-ry)}V${f(y0 + ry)}${a} ${f(rx)} ${f(-ry)}Z`;
  }
  return <path d={d} {...paint} />;
}

/**
 * The gadget as a painted toy. Its edge and its shine stay inside the outline of each part, so that the outline of the
 * whole thing is exactly that of its shadow.
 */
export function Gadget({ parts, mood }: { parts: readonly Part[]; mood: "calm" | "happy" | "sad" }) {
  const id = useId();
  const body = parts[0]!;
  const w = Math.min(body.w, 40) * 0.52;
  const h = Math.min(body.h * 0.34, w * 0.58);
  return (
    <>
      {parts.map((p, i) => {
        const [colour, edge] = PAINT[p.color] ?? PAINT[0];
        return (
          <g key={i} clipPath={`url(#${id}${i})`}>
            <clipPath id={`${id}${i}`}>
              <PartShape p={p} />
            </clipPath>
            <PartShape p={p} fill={edge} />
            <PartShape p={p} fill={colour} transform="translate(0 -2.2)" />
            <PartShape p={p} fill="#fff" opacity="0.3" transform={`translate(${f(-p.w * 0.12)} ${f(-p.h * 0.56)})`} />
          </g>
        );
      })}
      {/* Its face: a little screen with two lamps, in the middle of the biggest part. */}
      <g transform={`translate(${body.x} ${body.y})`}>
        <rect x={f(-w / 2)} y={f(-h / 2)} width={f(w)} height={f(h)} rx={f(h * 0.38)} fill="#2c1580" stroke="#1d0c5c" strokeWidth="0.8" />
        <g className={s.eyes} data-mood={mood}>
          {[-1, 1].map((side) =>
            mood === "calm" ? (
              <circle key={side} cx={f(side * w * 0.22)} r={f(h * 0.2)} fill={side < 0 ? "#6ff3ff" : "#ffd94a"} />
            ) : (
              <path
                key={side}
                d={`M${f(side * w * 0.22 - h * 0.2)} ${mood === "happy" ? f(h * 0.1) : f(-h * 0.02)}q${f(h * 0.2)} ${f(mood === "happy" ? -h * 0.42 : h * 0.3)} ${f(h * 0.4)} 0`}
                fill="none"
                stroke={side < 0 ? "#6ff3ff" : "#ffd94a"}
                strokeWidth={f(h * 0.15)}
                strokeLinecap="round"
              />
            ),
          )}
        </g>
      </g>
    </>
  );
}

/** A shadow: every part in one colour. `changed` paints the part that is off, and `was` marks where it should have been. */
export function Shade({ parts, changed, was }: { parts: readonly Part[]; changed?: Part; was?: Part }) {
  return (
    <>
      <g className={s.shade}>
        {parts.map((p, i) => (
          <PartShape key={i} p={p} />
        ))}
      </g>
      {changed && <PartShape p={changed} className={s.off} />}
      {was && <PartShape p={was} className={s.was} />}
    </>
  );
}

/** The joints of a brick wall. It fills whatever it lies in. */
export function Bricks({ rows = 5 }: { rows?: number }) {
  const h = 100 / rows;
  const d = Array.from({ length: rows }, (_, r) => `${r ? `M0 ${r * h}H100` : ""}${[0, 1, 2].map((c) => `M${c * 40 + (r % 2 ? 4 : 24)} ${r * h}v${h}`).join("")}`).join("");
  return (
    <svg className={s.bricks} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
