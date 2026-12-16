import type React from "react";
import { itemsOf, type Pan, type Shape } from "./logic";
import s from "./Counterweight.module.css";

const CX = 110;
const PIVOT = 80;
const ARM = 58;
const PLATE = 62;
const SIZE = 13;
const GAP = 2;
const PER_ROW = 4;

export function ShapeGlyph({ shape, x, y, size = SIZE }: { shape: Shape; x: number; y: number; size?: number }) {
  const h = size / 2;
  switch (shape) {
    case "circle":
      return <circle cx={x} cy={y} r={h * 0.86} className={s.circle} />;
    case "square":
      return <rect x={x - h * 0.9} y={y - h * 0.9} width={h * 1.8} height={h * 1.8} rx={size * 0.12} className={s.square} />;
    case "triangle":
      return <path d={`M${x} ${y - h} L${x + h * 1.08} ${y + h * 0.86} L${x - h * 1.08} ${y + h * 0.86} Z`} className={s.triangle} strokeLinejoin="round" />;
    case "diamond":
      return <path d={`M${x} ${y - h * 1.08} L${x + h * 0.9} ${y} L${x} ${y + h * 1.08} L${x - h * 0.9} ${y} Z`} className={s.diamond} strokeLinejoin="round" />;
  }
}

/** Items stacked on a plate whose top surface is at y=0, centred on x=0. */
function PlateLoad({ pan, question }: { pan: Pan | null; question?: boolean }) {
  if (!pan) {
    return question ? (
      <text x={0} y={-10} className={s.qmark} textAnchor="middle" dominantBaseline="central">
        ?
      </text>
    ) : null;
  }
  const items = itemsOf(pan);
  const rows: Shape[][] = [];
  for (let i = 0; i < items.length; i += PER_ROW) rows.push(items.slice(i, i + PER_ROW));
  return (
    <>
      {rows.map((row, r) =>
        row.map((shape, i) => {
          const w = row.length * SIZE + (row.length - 1) * GAP;
          const x = -w / 2 + SIZE / 2 + i * (SIZE + GAP);
          const y = -SIZE / 2 - 0.6 - r * (SIZE + GAP * 0.6);
          return <ShapeGlyph key={`${r}-${i}`} shape={shape} x={x} y={y} />;
        }),
      )}
    </>
  );
}

/**
 * A two-pan balance. `tilt` in degrees: positive drops the right side.
 * Pans stay level as the beam turns, like a kitchen balance.
 */
export function Scale({
  left,
  right,
  tilt = 0,
  question,
  label,
  style,
}: {
  left: Pan;
  right: Pan | null;
  tilt?: number;
  question?: boolean;
  label?: string;
  style?: React.CSSProperties;
}) {
  const rad = (tilt * Math.PI) / 180;
  const dx = ARM * Math.cos(rad);
  const dy = ARM * Math.sin(rad);
  const pan = (x: number, y: number, content: Pan | null, q?: boolean) => (
    <g className={s.pan} style={{ transform: `translate(${x}px, ${y}px)` }}>
      <line x1={0} y1={0} x2={0} y2={-7} className={s.stem} />
      <rect x={-PLATE / 2} y={-9} width={PLATE} height={2.4} rx={1.2} className={s.plate} />
      <g transform="translate(0 -9)">
        <PlateLoad pan={content} question={q} />
      </g>
    </g>
  );
  return (
    <svg viewBox={question ? "19 28 182 90" : "19 40 182 78"} className={s.scale} style={style} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <rect x={CX - 20} y={112} width={40} height={4} rx={2} className={s.base} />
      <line x1={CX} y1={PIVOT} x2={CX} y2={112} className={s.post} />
      <g className={s.beam} style={{ transform: `rotate(${tilt}deg)` }}>
        <line x1={CX - ARM} y1={PIVOT} x2={CX + ARM} y2={PIVOT} className={s.beamLine} />
        <circle cx={CX - ARM} cy={PIVOT} r={1.6} className={s.joint} />
        <circle cx={CX + ARM} cy={PIVOT} r={1.6} className={s.joint} />
      </g>
      <circle cx={CX} cy={PIVOT} r={2.6} className={s.pivot} />
      {pan(CX - dx, PIVOT - dy, left)}
      {pan(CX + dx, PIVOT + dy, right, question)}
    </svg>
  );
}
