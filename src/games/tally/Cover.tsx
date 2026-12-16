/** Card art: a number with a stream of operations trailing off. */
export function TallyCover() {
  const ops = ["+7", "×2", "−5", "÷3"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="40" y="62" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="30" fill="#f2f0ea">
        12
      </text>
      {ops.map((o, i) => (
        <text key={o} x={78 + i * 20} y={60 - i * 2} fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize={16 - i * 2} fill="#f0c866" opacity={1 - i * 0.22}>
          {o}
        </text>
      ))}
    </svg>
  );
}
