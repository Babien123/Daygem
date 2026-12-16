/** Card art: five coloured keys, one glowing, with a little tune above. */
export function RefrainCover() {
  const colors = ["#f08bb4", "#f0c866", "#6dd39a", "#6cc2c9", "#8b7cf6"];
  const tune = [2, 0, 3, 4, 1];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {tune.map((k, i) => (
        <circle key={i} cx={40 + i * 20} cy={36 - k * 4} r="3.4" fill={colors[k]} opacity={0.5 + i * 0.1} />
      ))}
      {colors.map((c, i) => (
        <rect key={i} x={28 + i * 21} y="50" width="18" height="38" rx="4" fill={c} opacity={i === 3 ? 0.95 : 0.28} stroke={c} />
      ))}
    </svg>
  );
}
