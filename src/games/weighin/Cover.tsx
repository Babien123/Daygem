/** Card art: a balance tipping toward 3/8 vs 2/5. */
export function WeighInCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M80 30 L72 80 H88 Z" fill="#3a3a44" />
      <g transform="rotate(8 80 30)">
        <rect x="24" y="28" width="112" height="4" rx="2" fill="#f0c866" />
        <text x="36" y="22" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill="#f2f0ea">
          3/8
        </text>
        <text x="110" y="22" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill="#f2f0ea">
          2/5
        </text>
      </g>
    </svg>
  );
}
