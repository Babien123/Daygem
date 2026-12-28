/**
 * Lit pieces for the estimation boards, like the ones on the covers: balls, bars, and any outline. Each is a flat colour
 * with its shade drawn over it, because phones that force dark pages turn light gradients black but leave flat fills alone.
 * Put <Shades id={id} hues={[...]} /> in the svg first, with an id of its own (useId).
 */
/** A white piece has the room's light on it, so its shade is the room's own colour. */
const ROOM = "color-mix(in srgb, var(--room-b) 58%, #fff)";
const HUES = {
  gold: { flat: "#ffc736", shade: "#e25f04", shine: "#fff3bf" },
  ivory: { flat: "#fffaf1", shade: ROOM, shine: "#ffffff" },
  silver: { flat: "#f6f7ff", shade: "#5f63bd", shine: "#ffffff" },
  violet: { flat: "#ad8aff", shade: "#4a18c0", shine: "#f1e8ff" },
  teal: { flat: "#4fe3da", shade: "#046f80", shine: "#e6fffd" },
  ruby: { flat: "#ff6b86", shade: "#a50630", shine: "#ffe6eb" },
  green: { flat: "#4be59a", shade: "#067345", shine: "#e6fff1" },
} as const;

export type ArtHue = keyof typeof HUES;

export function Shades({ id, hues }: { id: string; hues: readonly ArtHue[] }) {
  return (
    <defs>
      {hues.map((hue) => (
        <radialGradient key={`${hue}ball`} id={`${id}-${hue}-ball`} cx="0.36" cy="0.3" r="0.74">
          <stop offset="0.12" style={{ stopColor: HUES[hue].shade }} stopOpacity={0} />
          <stop offset="0.55" style={{ stopColor: HUES[hue].shade }} stopOpacity={0.3} />
          <stop offset="1" style={{ stopColor: HUES[hue].shade }} stopOpacity={0.92} />
        </radialGradient>
      ))}
      {hues.map((hue) => (
        <linearGradient key={`${hue}bar`} id={`${id}-${hue}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" style={{ stopColor: HUES[hue].shade }} stopOpacity={0} />
          <stop offset="1" style={{ stopColor: HUES[hue].shade }} stopOpacity={0.62} />
        </linearGradient>
      ))}
    </defs>
  );
}

export function Ball({ id, hue, x = 0, y = 0, r }: { id: string; hue: ArtHue; x?: number; y?: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={HUES[hue].flat} />
      <circle r={r} fill={`url(#${id}-${hue}-ball)`} />
      <ellipse cx={-r * 0.36} cy={-r * 0.44} rx={r * 0.32} ry={r * 0.18} fill={HUES[hue].shine} opacity={0.9} transform={`rotate(-34 ${-r * 0.36} ${-r * 0.44})`} />
    </g>
  );
}

interface RodProps {
  x: number;
  y: number;
  /** which way it points: 0 = right, then clockwise */
  deg: number;
  len: number;
  width: number;
  /** how far it reaches behind its start */
  back?: number;
  /** corner radius. Round ends unless set: a small one where the length is what counts. */
  rx?: number;
}

/** A bar's outline in one colour, for shadows. */
export function Rod({ x, y, deg, len, width, back = 0, rx = width / 2, fill, className }: RodProps & { fill?: string; className?: string }) {
  // The light side stays up whichever way it points.
  const up = Math.cos((deg * Math.PI) / 180) >= 0 ? 1 : -1;
  return <rect x={-back} y={-width / 2} width={len + back} height={width} rx={rx} fill={fill} className={className} transform={`translate(${x} ${y}) rotate(${deg}) scale(1 ${up})`} />;
}

export function Bar({ id, hue, ...rod }: RodProps & { id: string; hue: ArtHue }) {
  return (
    <>
      <Rod {...rod} fill={HUES[hue].flat} />
      <Rod {...rod} fill={`url(#${id}-${hue}-bar)`} />
    </>
  );
}

/**
 * A line of any shape as a lit tube. With `upTo` (0..1) only that much of it, from its start; the class can then animate
 * stroke-dashoffset, counted in whole lines, to let it grow.
 */
export function Tube({ hue, d, width, upTo, className }: { hue: ArtHue; d: string; width: number; upTo?: number; className?: string }) {
  const { flat, shade, shine } = HUES[hue];
  const line = { d, fill: "none", strokeLinecap: "round", strokeLinejoin: "round", ...(upTo !== undefined && { pathLength: 1, strokeDasharray: `${upTo} 2` }) } as const;
  return (
    <g className={className}>
      <path {...line} style={{ stroke: shade }} strokeWidth={width} />
      <path {...line} stroke={flat} strokeWidth={width * 0.82} transform={`translate(${-width * 0.03} ${-width * 0.06})`} />
      <path {...line} stroke={shine} strokeWidth={width * 0.2} transform={`translate(${-width * 0.12} ${-width * 0.2})`} />
    </g>
  );
}

/** Any closed outline, lit like a ball. */
export function Solid({ id, hue, d, className }: { id: string; hue: ArtHue; d: string; className?: string }) {
  return (
    <>
      <path d={d} fill={HUES[hue].flat} />
      <path d={d} fill={`url(#${id}-${hue}-ball)`} className={className} />
    </>
  );
}
