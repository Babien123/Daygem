/** Card art: four instrument strips, one of them gone dark and dashed. */
export function DropoutCover() {
  const rows = [
    { c: "#ec6fd6", hits: [0, 4, 8, 12], y: 22 },
    { c: "#5fc8f0", hits: [4, 12], y: 40 },
    { c: "#f4b860", hits: [0, 2, 4, 6, 8, 10, 12, 14], y: 58, gone: true },
    { c: "#a58cff", hits: [0, 3, 6, 8, 11, 14], y: 76 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {rows.map((r) => (
        <g key={r.y}>
          <circle cx="22" cy={r.y} r="5" fill={r.gone ? "none" : r.c} stroke={r.c} strokeWidth="1.6" strokeDasharray={r.gone ? "2 2" : undefined} />
          {Array.from({ length: 16 }, (_, k) => {
            const on = r.hits.includes(k);
            return (
              <rect
                key={k}
                x={36 + k * 7.4}
                y={r.y - 3}
                width="5.4"
                height="6"
                rx="1.5"
                fill={on && !r.gone ? r.c : "rgba(255,255,255,0.08)"}
                stroke={on && r.gone ? r.c : "none"}
                strokeOpacity="0.6"
                strokeDasharray="1.5 1.5"
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
