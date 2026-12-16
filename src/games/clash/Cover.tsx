/** Card art: the word BLUE printed in red, above four colour buttons. */
export function ClashCover() {
  const cs = ["#ff5a4e", "#4f8dff", "#3fcf7f", "#ffd23f"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="80" y="50" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="26" fill="#ff5a4e">BLUE</text>
      {cs.map((c, i) => (
        <rect key={c} x={44 + i * 19} y="64" width="15" height="15" rx="3.5" fill={c} />
      ))}
    </svg>
  );
}
