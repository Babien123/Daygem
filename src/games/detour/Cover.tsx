/** Card art: a pawn on a winding route round golden walls. */
export function DetourCover() {
  const c = 13;
  const ox = 39;
  const oy = 4;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 49 }, (_, i) => (
        <rect key={i} x={ox + (i % 7) * c + 1} y={oy + Math.floor(i / 7) * c + 1} width={c - 2} height={c - 2} rx="2.5" fill={Math.floor(i / 7) === 0 ? "#26302a" : "#1e222c"} />
      ))}
      <rect x={ox + 1 * c + 1} y={oy + 3 * c - 1.6} width={2 * c - 2} height="3.2" rx="1.6" fill="#e6b450" />
      <rect x={ox + 4 * c + 1} y={oy + 2 * c - 1.6} width={2 * c - 2} height="3.2" rx="1.6" fill="#e6b450" />
      <rect x={ox + 4 * c - 1.6} y={oy + 4 * c + 1} width="3.2" height={2 * c - 2} rx="1.6" fill="#e6b450" />
      <path d={`M${ox + 3.5 * c} ${oy + 6.5 * c} V ${oy + 3.5 * c} H ${ox + 3.5 * c} V ${oy + 2.5 * c} H ${ox + 3.5 * c} V ${oy + 0.5 * c}`} stroke="#9be3b4" strokeWidth="1.4" strokeDasharray="2 2" fill="none" />
      <circle cx={ox + 3.5 * c} cy={oy + 5.5 * c} r="4.5" fill="#f2efe6" />
      <circle cx={ox + 3.5 * c} cy={oy + 1.5 * c} r="4.5" fill="#5b6884" />
    </svg>
  );
}
