/** Card art: a small nonogram with its clues, half painted in. */
export function PixelsCover() {
  const pic = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  const painted = 26;
  let k = 0;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {pic.map((row, r) =>
        [...row].map((ch, c) => {
          const on = ch === "#" && k++ < painted;
          return <rect key={`${r}-${c}`} x={54 + c * 11} y={26 + r * 11} width="10" height="10" rx="1.5" fill={on ? "#f2708a" : "#1c1d22"} />;
        }),
      )}
      {["2 2", "7", "7", "5", "3", "1"].map((t, r) => (
        <text key={t + r} x="49" y={34 + r * 11} textAnchor="end" fontSize="7.5" fill="#a3a3ad" fontFamily="system-ui, sans-serif">
          {t}
        </text>
      ))}
      {["2", "4", "5", "5", "5", "4", "2"].map((t, c) => (
        <text key={c} x={59 + c * 11} y="21" textAnchor="middle" fontSize="7.5" fill="#a3a3ad" fontFamily="system-ui, sans-serif">
          {t}
        </text>
      ))}
    </svg>
  );
}
