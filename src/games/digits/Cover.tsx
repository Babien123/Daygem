/** Card art: a long number, the last digits fading out of memory. */
export function DigitsCover() {
  const digits = "73859146".split("");
  return (
    <svg viewBox="0 0 200 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {digits.map((d, i) => (
        <text key={i} x={36 + i * 18} y={60} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="26" fill="#f4f4f6" opacity={i < 5 ? 1 : 0.6 - (i - 5) * 0.2}>
          {d}
        </text>
      ))}
      <rect x="28" y="72" width="144" height="3" rx="1.5" fill="#1e1e23" />
      <rect x="28" y="72" width="62" height="3" rx="1.5" fill="#8b7cf6" />
    </svg>
  );
}
