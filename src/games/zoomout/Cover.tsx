import cover from "./cover.json";

// A pre-cut stretch of Norway's coast near Lofoten (scripts/build-zoomout-data.mjs), never the game data.
const COVER = cover as { ext: [[number, number], [number, number]]; land: { n: string; d: string }[] };

/** Card art: a close-up of one lit coastline with a camera frame pulling back from it. */
export function ZoomOutCover() {
  const [[x0, y0], [x1, y1]] = COVER.ext;
  const w = x1 - x0;
  const h = y1 - y0;
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.5;
  const frame = (f: number, o: number) => {
    const fw = w * f;
    const fh = h * f;
    const l = fw * 0.16;
    const L = cx - fw / 2;
    const T = cy - fh / 2;
    const R = cx + fw / 2;
    const B = cy + fh / 2;
    return (
      <path
        d={`M${L} ${T + l}V${T}H${L + l}M${R - l} ${T}H${R}V${T + l}M${R} ${B - l}V${B}H${R - l}M${L + l} ${B}H${L}V${B - l}`}
        fill="none"
        stroke="#b9adff"
        strokeOpacity={o}
        strokeWidth={0.32}
        strokeLinecap="round"
      />
    );
  };
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden style={{ width: "100%", height: "100%", background: "#0b1118" }}>
      <g transform="scale(0.01)">
        {COVER.land.map((p) => (
          <path key={p.n} d={p.d} fill={p.n === "Norway" ? "#5d5a8c" : "#23262e"} stroke="#0b0d11" strokeWidth={8} strokeLinejoin="round" />
        ))}
      </g>
      {frame(0.3, 0.95)}
      {frame(0.56, 0.6)}
      {frame(0.82, 0.3)}
    </svg>
  );
}
