/** Card art: a letter grid with two words circled. */
export function SeekCover() {
  const rows = ["QHARPZ", "VIOLIN", "TPLDEU", "FLUTEB", "KOBOEW"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="46" y1="40" x2="114" y2="40" stroke="rgba(168,207,110,0.4)" strokeWidth="11" strokeLinecap="round" />
      <line x1="46" y1="68" x2="100" y2="68" stroke="rgba(185,140,240,0.4)" strokeWidth="11" strokeLinecap="round" />
      {rows.map((r, y) =>
        [...r].map((ch, x) => (
          <text key={`${x}${y}`} x={46 + x * 13.6} y={26 + y * 14} textAnchor="middle" dominantBaseline="central" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="10" fill={y === 1 || (y === 3 && x < 5) ? "#f2f0ea" : "#6d6b76"}>
            {ch}
          </text>
        )),
      )}
    </svg>
  );
}
