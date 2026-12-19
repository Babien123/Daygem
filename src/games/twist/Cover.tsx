/** Card art: four corners, one mid-turn, with a near-five. */
export function TwistCover() {
  const dot = (cx: number, cy: number, f: string, k: string) => <circle key={k} cx={cx} cy={cy} r="5" fill={f} />;
  const quad = (ox: number, oy: number, cells: string, rot = 0, key = "") => (
    <g key={key} transform={`rotate(${rot} ${ox + 18} ${oy + 18})`}>
      <rect x={ox} y={oy} width="36" height="36" rx="7" fill="#1c1f29" stroke="#3b4152" />
      {[...cells].map((ch, i) => dot(ox + 7 + (i % 3) * 11, oy + 7 + Math.floor(i / 3) * 11, ch === "y" ? "#f2efe6" : ch === "a" ? "#5b6884" : ch === "s" ? "#4a4f59" : "#0d0f14", `${key}${i}`))}
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {quad(40, 10, "y..ya..y.", 0, "a")}
      {quad(80, 10, "...a..s..", 14, "b")}
      {quad(40, 52, "y...a..a.", 0, "c")}
      {quad(80, 52, ".a.......", 0, "d")}
      <path d="M118 6 A 26 26 0 0 1 126 30" stroke="#e6b450" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M126 30 l-5 -2 l4 -4" stroke="#e6b450" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
