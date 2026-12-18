import data from "@/games/data/cover-flipped.json";

// Just Italy's outline (scripts/build-geo-extra.mjs), not the whole game data.
const D = data as unknown as { d: string; box: [number, number, number, number] };
const [x0, y0, x1, y1] = D.box;
const cx = (x0 + x1) / 2;
const w = x1 - x0;
const h = y1 - y0;

/** Card art: Italy, and Italy in a mirror. */
export function FlippedCover() {
  const pad = h * 0.12;
  return (
    <svg viewBox={`${cx - w * 1.22} ${y0 - pad} ${w * 3.2} ${h + pad * 2}`} aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid meet">
      <g transform={`translate(${-w * 0.62} 0)`}>
        <path d={D.d} fill="#2a3b52" stroke="#e9eef8" strokeWidth={w * 0.012} strokeLinejoin="round" />
      </g>
      <line x1={cx + w * 0.38} x2={cx + w * 0.38} y1={y0} y2={y1} stroke="#8b7cf6" strokeWidth={w * 0.012} strokeDasharray={`${w * 0.04} ${w * 0.04}`} />
      <g transform={`translate(${cx * 2 + w * 0.38 * 2 + w * 0.62} 0) scale(-1 1)`}>
        <path d={D.d} fill="#2a2440" stroke="#b9aefc" strokeWidth={w * 0.012} strokeLinejoin="round" />
      </g>
    </svg>
  );
}
