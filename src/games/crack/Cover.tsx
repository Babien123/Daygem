/** Card art: two rows of cut gems, the second one cracked. */
export function CrackCover() {
  const rows: [string, string][] = [
    ["CRANE", "rnroo"],
    ["CHAIR", "rrrrr"],
  ];
  const fill = { r: "#2fb672", n: "#e9a43c", o: "#26262d" } as const;
  const oct = (x: number, y: number, s: number) => {
    const c = s * 0.24;
    return `${x + c},${y} ${x + s - c},${y} ${x + s},${y + c} ${x + s},${y + s - c} ${x + s - c},${y + s} ${x + c},${y + s} ${x},${y + s - c} ${x},${y + c}`;
  };
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {rows.map(([w, m], r) =>
        [...w].map((ch, i) => {
          const x = 27 + i * 22;
          const y = 22 + r * 30;
          const k = m[i] as keyof typeof fill;
          return (
            <g key={`${r}-${i}`}>
              <polygon points={oct(x, y, 20)} fill={fill[k]} stroke={k === "o" ? "#3a3a44" : "#ffffff66"} strokeWidth="1" />
              <text x={x + 10} y={y + 14} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill={k === "o" ? "#85858f" : "#fff"}>
                {ch}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}
