import { SymbolArt } from "./SymbolArt";

/** Card art: two cards showing the same blue star, a twin. */
export function TwinsCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[36, 86].map((x, i) => (
        <g key={x} transform={`rotate(${i ? 4 : -4} ${x + 19} 50)`}>
          <rect x={x} y="22" width="38" height="52" rx="7" fill="#efece6" stroke="#4fe08a" strokeWidth="2" />
          <svg x={x + 7} y="36" width="24" height="24" viewBox="0 0 100 100">
            <SymbolArt sym={{ shape: 4, ink: 1 }} />
          </svg>
        </g>
      ))}
      <text x="80" y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="16" fill="#4fe08a">
        =
      </text>
    </svg>
  );
}
