import cover from "./cover.json";

// Land and the night side at one fixed moment, pre-cut by scripts/build-daylight-cover.mjs.
const COVER = cover as { land: string; night: string; sun: [number, number]; sphere: string };

/** Card art: the world on a June morning, with the night side and the midnight sun in the far north. */
export function DaylightCover() {
  const [sx, sy] = COVER.sun;
  return (
    <svg viewBox="40 40 920 440" preserveAspectRatio="xMidYMid slice" aria-hidden style={{ width: "100%", height: "100%", background: "#0c0c0f" }}>
      <defs>
        <radialGradient id="daylight-cover-sun">
          <stop offset="0" stopColor="#f6cf6b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f6cf6b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={COVER.sphere} fill="#142231" />
      <circle cx={sx} cy={sy} r={170} fill="url(#daylight-cover-sun)" />
      <path d={COVER.land} fill="#3a3f4b" stroke="#0b0d11" strokeWidth="1" strokeLinejoin="round" />
      <path d={COVER.night} fill="#03050c" fillOpacity="0.55" stroke="#f3c969" strokeOpacity="0.55" strokeWidth="2" />
      <circle cx={sx} cy={sy} r={13} fill="#f6cf6b" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={sx} y1={sy - 19} x2={sx} y2={sy - 27} stroke="#f6cf6b" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 45} ${sx} ${sy})`} />
      ))}
    </svg>
  );
}
