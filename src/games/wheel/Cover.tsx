/** Card art: the letter wheel with a word being traced through the centre gem. */
export function WheelCover() {
  const outer = ["P", "L", "N", "E", "T", "R", "C"];
  const at = (i: number) => ({ x: 80 + 34 * Math.cos((i / 7) * 2 * Math.PI - Math.PI / 2), y: 50 + 34 * Math.sin((i / 7) * 2 * Math.PI - Math.PI / 2) });
  const trace = [at(0), at(1), { x: 80, y: 50 }, at(2), at(3)];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="50" r="46" fill="#14170f" stroke="#a8cf6e" strokeOpacity="0.3" />
      <polyline points={trace.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} fill="none" stroke="#a8cf6e" strokeOpacity="0.75" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {outer.map((ch, i) => {
        const p = at(i);
        return (
          <g key={ch}>
            <circle cx={p.x} cy={p.y} r="9" fill="#2b3222" stroke="#a8cf6e" strokeOpacity="0.5" />
            <text x={p.x} y={p.y + 3.8} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10.5" fill="#f2f0ea">
              {ch}
            </text>
          </g>
        );
      })}
      <polygon points="80,38 91,44 91,56 80,62 69,56 69,44" fill="#b9df82" />
      <text x="80" y="54.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill="#13170e">
        A
      </text>
    </svg>
  );
}
